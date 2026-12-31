const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const express = require('express');
const { once } = require('node:events');
const BuilderPortfolio = require('../src/models/BuilderPortfolio');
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
