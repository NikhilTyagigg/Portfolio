const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const express = require('express');
const { once } = require('node:events');
const BuilderPortfolio = require('../src/models/BuilderPortfolio');
const BuilderResumeFile = require('../src/models/BuilderResumeFile');
const BuilderResumeVersion = require('../src/models/BuilderResumeVersion');
const builderRoutes = require('../src/routes/portfolioBuilderRoutes');
const authMiddleware = require('../src/middleware/authMiddleware');
const {
  builderSigningSecret,
  comparePassword,
  hashPassword,
  normalizeUsername,
  publicPortfolio,
  sanitizePortfolioUpdate,
  validateUsername
} = require('../src/utils/portfolioBuilder');

test('usernames are normalized and restricted to safe URL characters', () => {
  assert.equal(normalizeUsername('  My-Portfolio_1 '), 'my-portfolio_1');
  assert.equal(validateUsername('my-portfolio_1'), true);
  assert.equal(validateUsername('../admin'), false);
  assert.equal(validateUsername('ab'), false);
});

test('portfolio updates accept profile content but reject account and owner fields', () => {
  const updates = sanitizePortfolioUpdate({
    name: '  Ada Lovelace ',
    skills: [' JavaScript ', 'React'],
    projects: [{ title: 'Compiler', description: 'A project', techStack: ['JS'] }]
  });

  assert.deepEqual(updates, {
    name: 'Ada Lovelace',
    skills: ['JavaScript', 'React'],
    projects: [{ title: 'Compiler', description: 'A project', techStack: ['JS'] }]
  });
  assert.throws(() => sanitizePortfolioUpdate({ email: 'other@example.com' }), /unsupported fields/);
  assert.throws(() => sanitizePortfolioUpdate({ projects: [{ title: '' }] }), /title is required/);
  assert.throws(() => sanitizePortfolioUpdate({ skills: Array(31).fill('skill') }), /no more than 30/);
});

test('password hashes verify without accepting malformed or incorrect values', () => {
  const hashed = hashPassword('a-unique-long-password');
  assert.equal(comparePassword('a-unique-long-password', hashed), true);
  assert.equal(comparePassword('incorrect-password', hashed), false);
  assert.equal(comparePassword('anything', 'invalid'), false);
});

test('builder tokens use a signature separate from the legacy admin API', () => {
  const token = jwt.sign(
    { id: 'builder-account-id', scope: 'portfolio-builder' },
    builderSigningSecret()
  );
  assert.equal(jwt.verify(token, builderSigningSecret()).scope, 'portfolio-builder');
  assert.throws(() => jwt.verify(token, process.env.JWT_SECRET || 'portfolio-secret'));
});

test('public portfolio response excludes private account data', () => {
  const result = publicPortfolio({
    name: 'Ada',
    username: 'ada',
    email: 'private@example.com',
    password: 'hashed-secret',
    skills: ['JavaScript'],
    projects: [],
    experience: [],
    education: []
  });
  assert.equal(result.username, 'ada');
  assert.equal(Object.hasOwn(result, 'email'), false);
  assert.equal(Object.hasOwn(result, 'password'), false);
});

test('builder updates are owner-scoped and builder tokens cannot access legacy admin routes', async (context) => {
  const originalFindOneAndUpdate = BuilderPortfolio.findOneAndUpdate;
  const originalFindOne = BuilderPortfolio.findOne;
  let updateFilter;
  BuilderPortfolio.findOneAndUpdate = async (filter) => {
    updateFilter = filter;
    return {
      name: 'Updated account',
      username: 'account-a',
      skills: [],
      projects: [],
      experience: [],
      education: []
    };
  };
  BuilderPortfolio.findOne = async () => ({
    name: 'Private account',
    username: 'account-a',
    email: 'private@example.com',
    password: 'not-public',
    skills: [],
    projects: [],
    experience: [],
    education: []
  });

  const app = express();
  app.use(express.json());
  app.use('/builder', builderRoutes);
  app.get('/legacy-protected', authMiddleware, (req, res) => res.json({ ok: true }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(async () => {
    BuilderPortfolio.findOneAndUpdate = originalFindOneAndUpdate;
    BuilderPortfolio.findOne = originalFindOne;
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const token = jwt.sign(
    { id: 'account-a', scope: 'portfolio-builder' },
    builderSigningSecret()
  );
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const invalidUpdate = await fetch(`${baseUrl}/builder/me`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ name: 'Updated account', username: 'account-b' })
  });
  assert.equal(invalidUpdate.status, 400);
  assert.equal(updateFilter, undefined);

  const updateResponse = await fetch(`${baseUrl}/builder/me`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ name: 'Updated account' })
  });
  assert.equal(updateResponse.status, 200);
  assert.equal(updateFilter._id, 'account-a');
  assert.equal(updateFilter.isActive, true);

  const publicResponse = await fetch(`${baseUrl}/builder/portfolio/account-a`);
  const publicData = await publicResponse.json();
  assert.equal(publicResponse.status, 200);
  assert.equal(Object.hasOwn(publicData, 'email'), false);
  assert.equal(Object.hasOwn(publicData, 'password'), false);

  const legacyResponse = await fetch(`${baseUrl}/legacy-protected`, { headers });
  assert.equal(legacyResponse.status, 401);
});

test('two owners publish isolated snapshots, publish edits without changing slugs, and can unpublish independently', async (context) => {
  const originalFindOne = BuilderPortfolio.findOne;
  const originalFindOneAndUpdate = BuilderPortfolio.findOneAndUpdate;
  const originalVersionFindOne = BuilderResumeVersion.findOne;
  const originalLegacyResumeFindOne = BuilderResumeFile.findOne;
  const accounts = new Map([
    ['owner-a', {
      _id: 'owner-a',
      username: 'vyomdeveloper',
      portfolioSlug: 'vyomdeveloper',
      email: 'private-a@example.com',
      password: 'private-password-a',
      name: 'Vyom Developer',
      headline: 'Software Engineer',
      themePreset: 'software_engineer',
      templateId: 'software_engineer',
      templateVersion: '1.0.0',
      themeConfiguration: { accent: '#2563eb' },
      animationConfiguration: { splashEnabled: true, sceneEnabled: true, scrollAnimations: true },
      skills: ['Node.js'],
      projects: [{ title: 'Private-A project', description: 'Owner A project' }],
      resumeFile: { originalName: 'a.pdf', versionId: 'resume-a' },
      draftData: {
        name: 'Vyom Developer',
        username: 'vyomdeveloper',
        portfolioSlug: 'vyomdeveloper',
        headline: 'Software Engineer',
        themePreset: 'software_engineer',
        templateId: 'software_engineer',
        templateVersion: '1.0.0',
        themeConfiguration: { accent: '#2563eb' },
        animationConfiguration: { splashEnabled: true, sceneEnabled: true, scrollAnimations: true },
        skills: ['Node.js'],
        projects: [{ title: 'Private-A project', description: 'Owner A project' }],
        resumeFileVersionId: 'resume-a',
        allowResumeDownload: true
      },
      isActive: true,
      publishStatus: 'DRAFT',
      isPublished: false,
      publishedVersion: 0
    }],
    ['owner-b', {
      _id: 'owner-b',
      username: 'data-vyom',
      portfolioSlug: 'data-vyom',
      email: 'private-b@example.com',
      password: 'private-password-b',
      name: 'Data Vyom',
      headline: 'Data Analyst',
      themePreset: 'data_analyst',
      templateId: 'data_analyst',
      templateVersion: '2.1.0',
      themeConfiguration: { accent: '#0d9488' },
      animationConfiguration: { splashEnabled: false, sceneEnabled: true, scrollAnimations: true },
      skills: ['SQL'],
      projects: [{ title: 'Private-B project', description: 'Owner B project' }],
      resumeFile: { originalName: 'b.pdf', versionId: 'resume-b' },
      draftData: {
        name: 'Data Vyom',
        username: 'data-vyom',
        portfolioSlug: 'data-vyom',
        headline: 'Data Analyst',
        themePreset: 'data_analyst',
        templateId: 'data_analyst',
        templateVersion: '2.1.0',
        themeConfiguration: { accent: '#0d9488' },
        animationConfiguration: { splashEnabled: false, sceneEnabled: true, scrollAnimations: true },
        skills: ['SQL'],
        projects: [{ title: 'Private-B project', description: 'Owner B project' }],
        resumeFileVersionId: 'resume-b',
        allowResumeDownload: true
      },
      isActive: true,
      publishStatus: 'DRAFT',
      isPublished: false,
      publishedVersion: 0
    }]
  ]);

  BuilderPortfolio.findOne = async (filter) => {
    if (filter._id) return accounts.get(String(filter._id)) || null;
    const slug = filter.$or?.[0]?.username;
    return [...accounts.values()].find((account) => (
      account.isActive && (account.username === slug || account.portfolioSlug === slug)
    )) || null;
  };
  BuilderPortfolio.findOneAndUpdate = async (filter, update) => {
    const account = accounts.get(String(filter._id));
    if (!account || !account.isActive) return null;
    Object.assign(account, update.$set || {});
    for (const [field, amount] of Object.entries(update.$inc || {})) {
      account[field] = (account[field] || 0) + amount;
    }
    return account;
  };
  BuilderResumeVersion.findOne = (filter) => ({
    select: async () => ({
      mimeType: 'application/pdf',
      data: Buffer.from(String(filter._id))
    })
  });

  const app = express();
  app.use(express.json());
  app.use('/builder', builderRoutes);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(async () => {
    BuilderPortfolio.findOne = originalFindOne;
    BuilderPortfolio.findOneAndUpdate = originalFindOneAndUpdate;
    BuilderResumeVersion.findOne = originalVersionFindOne;
    BuilderResumeFile.findOne = originalLegacyResumeFindOne;
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const tokenFor = (id) => jwt.sign(
    { id, scope: 'portfolio-builder' },
    builderSigningSecret()
  );
  const publish = async (id) => fetch(`${baseUrl}/builder/me/publish`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenFor(id)}`, 'Content-Type': 'application/json' },
    body: '{}'
  });

  const [publishA, publishB] = await Promise.all([publish('owner-a'), publish('owner-b')]);
  assert.equal(publishA.status, 200);
  assert.equal(publishB.status, 200);
  const resultA = await publishA.json();
  const resultB = await publishB.json();
  assert.equal(resultA.publicUrl.endsWith('/portfolio/vyomdeveloper'), true);
  assert.equal(resultB.publicUrl.endsWith('/portfolio/data-vyom'), true);

  const publicA = await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper`);
  const publicB = await fetch(`${baseUrl}/builder/portfolio/data-vyom`);
  const dataA = await publicA.json();
  const dataB = await publicB.json();
  assert.equal(publicA.status, 200);
  assert.equal(publicB.status, 200);
  assert.equal(dataA.templateId, 'software_engineer');
  assert.equal(dataB.templateId, 'data_analyst');
  assert.equal(dataA.projects[0].title, 'Private-A project');
  assert.equal(dataB.projects[0].title, 'Private-B project');
  assert.equal(Object.hasOwn(dataA, 'email'), false);
  assert.equal(Object.hasOwn(dataB, 'resumeFileVersionId'), false);
  const resumeA = await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper/resume`);
  const resumeB = await fetch(`${baseUrl}/builder/portfolio/data-vyom/resume`);
  assert.equal((await resumeA.text()), 'resume-a');
  assert.equal((await resumeB.text()), 'resume-b');

  accounts.get('owner-a').resumeFile = {
    originalName: 'new-draft-resume.pdf',
    versionId: 'resume-a-draft'
  };
  accounts.get('owner-a').draftData = {
    ...accounts.get('owner-a').draftData,
    resumeFileVersionId: 'resume-a-draft',
    resumeFileName: 'new-draft-resume.pdf'
  };
  const stillPublishedResume = await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper/resume`);
  assert.equal(stillPublishedResume.headers.get('content-disposition'), 'attachment; filename="a.pdf"');
  assert.equal(await stillPublishedResume.text(), 'resume-a');

  const seoA = await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper/seo`);
  const seoHtml = await seoA.text();
  assert.equal(seoA.status, 200);
  assert.match(seoHtml, /Vyom Developer — Software Engineer/);
  assert.match(seoHtml, /property="og:image"/);
  assert.match(seoHtml, /application\/ld\+json/);

  const editResponse = await fetch(`${baseUrl}/builder/me`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenFor('owner-a')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      headline: 'Updated Engineer',
      themeConfiguration: { accent: '#dc2626' },
      animationConfiguration: {
        splashEnabled: false,
        sceneEnabled: false,
        scrollAnimations: false,
        parallaxIntensity: 0
      }
    })
  });
  assert.equal(editResponse.status, 200);
  assert.equal(accounts.get('owner-a').hasUnpublishedChanges, true);
  const stillPublished = await (await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper`)).json();
  assert.equal(stillPublished.headline, 'Software Engineer');
  assert.equal(stillPublished.themeConfiguration.accent, '#2563eb');
  assert.equal(stillPublished.animationConfiguration.splashEnabled, true);

  const republishResponse = await publish('owner-a');
  const republished = await republishResponse.json();
  const updatedPublic = await (await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper`)).json();
  assert.equal(republished.publicPath, '/portfolio/vyomdeveloper');
  assert.equal(republished.publishedVersion, 2);
  assert.equal(updatedPublic.headline, 'Updated Engineer');
  assert.equal(updatedPublic.themeConfiguration.accent, '#dc2626');
  assert.equal(updatedPublic.animationConfiguration.sceneEnabled, false);
  const updatedResume = await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper/resume`);
  assert.equal(updatedResume.headers.get('content-disposition'), 'attachment; filename="new-draft-resume.pdf"');
  assert.equal(await updatedResume.text(), 'resume-a-draft');

  const unpublishB = await fetch(`${baseUrl}/builder/me/unpublish`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenFor('owner-b')}` }
  });
  assert.equal(unpublishB.status, 200);
  assert.equal((await fetch(`${baseUrl}/builder/portfolio/data-vyom`)).status, 404);
  assert.equal((await fetch(`${baseUrl}/builder/portfolio/data-vyom/seo`)).status, 404);
  assert.equal((await fetch(`${baseUrl}/builder/portfolio/data-vyom/resume`)).status, 404);
  assert.equal((await fetch(`${baseUrl}/builder/portfolio/vyomdeveloper`)).status, 200);

  const ownerA = await fetch(`${baseUrl}/builder/me`, {
    headers: { Authorization: `Bearer ${tokenFor('owner-a')}` }
  });
  assert.equal((await ownerA.json()).username, 'vyomdeveloper');
  assert.equal(accounts.get('owner-b').name, 'Data Vyom');

  const crossOwnerEdit = await fetch(`${baseUrl}/builder/me`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenFor('owner-a')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'owner-b', name: 'Attempted takeover' })
  });
  assert.equal(crossOwnerEdit.status, 400);
  assert.equal(accounts.get('owner-b').name, 'Data Vyom');
});
