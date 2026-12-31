const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const BuilderPortfolio = require('../models/BuilderPortfolio');
const BuilderResumeFile = require('../models/BuilderResumeFile');
const BuilderResumeVersion = require('../models/BuilderResumeVersion');
const builderAuthMiddleware = require('../middleware/builderAuthMiddleware');
const {
  buildOgSvg,
  buildPortfolioSnapshot,
  buildSeoHtml,
  buildThemeConfiguration,
  builderSigningSecret,
  comparePassword,
  hashPassword,
  isReservedUsername,
  normalizeUsername,
  publicPortfolio,
  publicPublishedPortfolio,
  resolvePublishStatus,
  sanitizePortfolioUpdate,
  validatePortfolioForPublish,
  validateUsername
} = require('../utils/portfolioBuilder');
const {
  MAX_FILE_BYTES,
  extractTextFromResume,
  parseResumeText
} = require('../utils/resumeParser');

const router = express.Router();

const BUILDER_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/builder-resumes');

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 }
});

const createToken = (account) => jwt.sign(
  { id: account._id.toString(), scope: 'portfolio-builder' },
  builderSigningSecret(),
  { expiresIn: '7d' }
);

const accountResponse = (account) => {
  const publishStatus = resolvePublishStatus(account);
  return {
    id: account._id.toString(),
    username: account.username,
    portfolioSlug: account.portfolioSlug || account.username,
    name: account.name,
    hasGeneratedPortfolio: Boolean(account.hasGeneratedPortfolio),
    publishStatus,
    isPublished: publishStatus === 'PUBLISHED',
    hasUnpublishedChanges: Boolean(account.hasUnpublishedChanges)
  };
};

const getOptionalBuilderId = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(authHeader.slice('Bearer '.length), builderSigningSecret());
    return decoded.scope === 'portfolio-builder' && decoded.id ? decoded.id : null;
  } catch {
    return null;
  }
};

const getClientBaseUrl = (req) => {
  const configured = (process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');
  if (configured && configured !== '*') return configured;
  const origin = req.headers.origin;
  if (process.env.NODE_ENV !== 'production' && origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/+$/, '');
  }
  return 'https://portfolio-ten-kappa-nv07n7yzk1.vercel.app';
};

const mergeDraftData = (account, patch = {}) => {
  const base = typeof account.toObject === 'function' ? account.toObject() : account;
  const existingDraft = base.draftData && typeof base.draftData === 'object' ? base.draftData : {};
  const merged = { ...base, ...existingDraft, ...patch };
  return buildPortfolioSnapshot(merged, patch);
};

router.post('/auth/register', async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const username = normalizeUsername(body.username);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const { password } = body;

  if (!name || name.length > 80) {
    return res.status(400).json({ message: 'Name is required and must be 80 characters or fewer' });
  }
  if (!validateUsername(username)) {
    return res.status(400).json({ message: 'Username must be 3-30 characters using letters, numbers, _ or -' });
  }
  if (isReservedUsername(username)) {
    return res.status(409).json({ message: 'That username is reserved. Please choose another username.' });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return res.status(400).json({ message: 'Password must be 12-128 characters' });
  }

  try {
    const account = await BuilderPortfolio.create({
      name,
      username,
      portfolioSlug: username,
      email,
      password: hashPassword(password),
      hasGeneratedPortfolio: false,
      publishStatus: 'DRAFT',
      isPublished: false
    });
    return res.status(201).json({
      token: createToken(account),
      user: accountResponse(account)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Username or email is already registered' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Portfolio builder registration failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Registration failed' });
  }
});

router.post('/auth/login', async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const identity = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const { password } = body;
  if (!identity || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const account = await BuilderPortfolio.findOne({ email: identity }).select('+password');
    if (!account || !account.isActive || !comparePassword(password, account.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    return res.json({ token: createToken(account), user: accountResponse(account) });
  } catch (error) {
    console.error('Portfolio builder login failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Login failed' });
  }
});

router.get('/me', builderAuthMiddleware, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const account = await BuilderPortfolio.findById(req.builder.id);
    if (!account || !account.isActive) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }
    return res.json(publicPortfolio(account));
  } catch (error) {
    console.error('Loading builder account failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to load portfolio' });
  }
});

router.put('/me', builderAuthMiddleware, async (req, res) => {
  let updates;
  try {
    updates = sanitizePortfolioUpdate(req.body);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  try {
    const account = await BuilderPortfolio.findOne({ _id: req.builder.id, isActive: true });
    if (!account) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }

    const publishStatus = resolvePublishStatus(account);
    const isCurrentlyPublished = publishStatus === 'PUBLISHED';

    // Sync templateId and themePreset when either is updated
    if (updates.themePreset && !updates.templateId) updates.templateId = updates.themePreset;
    if (updates.templateId && !updates.themePreset) updates.themePreset = updates.templateId;
    if (updates.templateId) {
      updates.themeConfiguration = buildThemeConfiguration(updates.templateId, updates.themeConfiguration);
    }

    // Always update draft snapshot; if already published, keep publishedData untouched until "Publish Changes"
    const nextDraft = mergeDraftData(account, updates);
    const setFields = isCurrentlyPublished
      ? { draftData: nextDraft, hasUnpublishedChanges: true }
      : { ...updates, draftData: nextDraft, hasUnpublishedChanges: false };

    const updated = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true },
      { $set: setFields },
      { new: true, runValidators: true }
    );
    return res.json(publicPortfolio(updated));
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Saving builder portfolio failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to save portfolio' });
  }
});

router.patch('/me/settings', builderAuthMiddleware, async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  let sanitized;
  try {
    const allowedKeys = [
      'allowResumeDownload',
      'allowIndexing',
      'isPublished',
      'themePreset',
      'templateId',
      'templateVersion',
      'themeConfiguration',
      'animationConfiguration',
      'profilePicture'
    ];
    const filtered = Object.fromEntries(
      Object.entries(body).filter(([key]) => allowedKeys.includes(key))
    );
    if (Object.keys(filtered).length === 0) {
      return res.status(400).json({ message: 'No valid settings provided' });
    }
    sanitized = sanitizePortfolioUpdate(filtered);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  try {
    const account = await BuilderPortfolio.findOne({ _id: req.builder.id, isActive: true });
    if (!account) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }

    const currentStatus = resolvePublishStatus(account);
    const isCurrentlyPublished = currentStatus === 'PUBLISHED';

    // Handle explicit unpublish via settings toggle
    if (Object.hasOwn(sanitized, 'isPublished')) {
      if (sanitized.isPublished === false) {
        const unpublished = await BuilderPortfolio.findOneAndUpdate(
          { _id: req.builder.id, isActive: true },
          { $set: { publishStatus: 'UNPUBLISHED', isPublished: false } },
          { new: true, runValidators: true }
        );
        return res.json(publicPortfolio(unpublished));
      }
      // If setting isPublished: true, delegate cleanly to snapshot publishing logic
      const snapshot = mergeDraftData(account, {});
      validatePortfolioForPublish(snapshot);
      const published = await BuilderPortfolio.findOneAndUpdate(
        { _id: req.builder.id, isActive: true },
        {
          $set: {
            portfolioSlug: account.portfolioSlug || account.username,
            templateId: snapshot.templateId,
            templateVersion: snapshot.templateVersion,
            themePreset: snapshot.themePreset,
            themeConfiguration: snapshot.themeConfiguration,
            animationConfiguration: snapshot.animationConfiguration,
            publishedData: snapshot,
            draftData: snapshot,
            publishStatus: 'PUBLISHED',
            isPublished: true,
            hasUnpublishedChanges: false,
            publishedAt: new Date()
          },
          $inc: { publishedVersion: 1 }
        },
        { new: true, runValidators: true }
      );
      return res.json(publicPortfolio(published));
    }

    // Sync templateId & themePreset
    if (sanitized.themePreset && !sanitized.templateId) sanitized.templateId = sanitized.themePreset;
    if (sanitized.templateId && !sanitized.themePreset) sanitized.themePreset = sanitized.templateId;
    if (sanitized.templateId && !sanitized.themeConfiguration) {
      sanitized.themeConfiguration = buildThemeConfiguration(sanitized.templateId);
    }

    const nextDraft = mergeDraftData(account, sanitized);
    const setFields = isCurrentlyPublished
      ? { draftData: nextDraft, hasUnpublishedChanges: true }
      : { ...sanitized, draftData: nextDraft, hasUnpublishedChanges: false };

    const updated = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true },
      { $set: setFields },
      { new: true, runValidators: true }
    );
    return res.json(publicPortfolio(updated));
  } catch (error) {
    if (/required|must include|valid unique|upload a resume/i.test(error.message || '')) {
      return res.status(400).json({ message: error.message });
    }
    console.error('Updating builder settings failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to update settings' });
  }
});

router.post('/me/publish', builderAuthMiddleware, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const account = await BuilderPortfolio.findOne({ _id: req.builder.id, isActive: true });
    if (!account) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }

    const snapshot = mergeDraftData(account, {});
    try {
      validatePortfolioForPublish(snapshot);
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message });
    }

    const now = new Date();
    const portfolioSlug = account.portfolioSlug || account.username;

    const updated = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true },
      {
        $set: {
          portfolioSlug,
          templateId: snapshot.templateId,
          templateVersion: snapshot.templateVersion || '1.0.0',
          themePreset: snapshot.themePreset,
          themeConfiguration: snapshot.themeConfiguration,
          animationConfiguration: snapshot.animationConfiguration,
          allowResumeDownload: snapshot.allowResumeDownload !== false,
          allowIndexing: snapshot.allowIndexing !== false,
          draftData: snapshot,
          publishedData: snapshot,
          publishStatus: 'PUBLISHED',
          isPublished: true,
          hasUnpublishedChanges: false,
          publishedAt: now
        },
        $inc: { publishedVersion: 1 }
      },
      { new: true, runValidators: true }
    );

    const publicPath = `/portfolio/${updated.portfolioSlug || updated.username}`;
    const publicUrl = `${getClientBaseUrl(req)}${publicPath}`;

    return res.json({
      published: true,
      publishStatus: 'PUBLISHED',
      portfolioSlug: updated.portfolioSlug || updated.username,
      publicPath,
      publicUrl,
      publishedVersion: updated.publishedVersion,
      publishedAt: updated.publishedAt,
      updatedAt: updated.updatedAt,
      portfolio: { ...publicPublishedPortfolio(updated), isOwner: true, hasUnpublishedChanges: false }
    });
  } catch (error) {
    console.error('Publishing builder portfolio failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to publish portfolio' });
  }
});

router.post('/me/unpublish', builderAuthMiddleware, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const account = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true },
      { $set: { publishStatus: 'UNPUBLISHED', isPublished: false } },
      { new: true, runValidators: true }
    );
    if (!account) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }
    return res.json({
      unpublished: true,
      publishStatus: 'UNPUBLISHED',
      portfolio: publicPortfolio(account)
    });
  } catch (error) {
    console.error('Unpublishing builder portfolio failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to unpublish portfolio' });
  }
});

router.post('/resume/generate', builderAuthMiddleware, (req, res) => {
  resumeUpload.single('resume')(req, res, async (uploadError) => {
    if (uploadError) {
      if (uploadError.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Resume file must be 5 MB or smaller.' });
      }
      return res.status(400).json({ message: uploadError.message || 'Invalid file upload.' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a PDF or DOCX resume file.' });
    }

    try {
      const account = await BuilderPortfolio.findById(req.builder.id);
      if (!account || !account.isActive) {
        return res.status(404).json({ message: 'Portfolio account not found' });
      }

      const { text, embeddedLinks, fileType } = await extractTextFromResume(req.file);
      const extracted = parseResumeText(text, {
        embeddedLinks,
        fallbackName: account.name
      });

      const allowResumeDownload = req.body?.allowResumeDownload !== 'false'
        && req.body?.allowResumeDownload !== false;
      const mimeType = fileType === 'docx'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf';
      const originalName = String(req.file.originalname || `resume.${fileType}`).slice(0, 180);

      // Persist resume file durably in MongoDB (survives restarts & Render ephemeral disk resets!)
      const resumeVersion = await BuilderResumeVersion.create({
        portfolioId: account._id,
        originalName,
        mimeType,
        size: req.file.size,
        data: req.file.buffer
      });

      const resumeMeta = {
        originalName,
        storedName: `version:${resumeVersion._id.toString()}`,
        versionId: resumeVersion._id.toString(),
        storage: 'mongodb',
        mimeType,
        size: req.file.size,
        uploadedAt: new Date()
      };

      const themeConfiguration = buildThemeConfiguration(extracted.themePreset);
      const currentStatus = resolvePublishStatus(account);
      const isCurrentlyPublished = currentStatus === 'PUBLISHED';

      const draftPatch = {
        ...extracted,
        templateId: extracted.themePreset,
        templateVersion: '1.0.0',
        themeConfiguration,
        animationConfiguration: account.animationConfiguration || {
          splashEnabled: true,
          scrollAnimations: true,
          parallaxIntensity: 1,
          sceneEnabled: true
        },
        allowResumeDownload,
        allowIndexing: account.allowIndexing !== false,
        profilePicture: account.profilePicture || ''
      };

      const tempWithResume = { ...(typeof account.toObject === 'function' ? account.toObject() : account), resumeFile: resumeMeta };
      const nextDraft = buildPortfolioSnapshot(tempWithResume, draftPatch);

      // If already published, keep live publishedData untouched until user clicks "Publish Changes"!
      const updateFields = isCurrentlyPublished
        ? {
          resumeFile: resumeMeta,
          draftData: nextDraft,
          hasGeneratedPortfolio: true,
          hasUnpublishedChanges: true,
          generatedAt: new Date()
        }
        : {
          ...draftPatch,
          portfolioSlug: account.portfolioSlug || account.username,
          resumeFile: resumeMeta,
          draftData: nextDraft,
          hasGeneratedPortfolio: true,
          hasUnpublishedChanges: false,
          generatedAt: new Date(),
          publishStatus: 'DRAFT',
          isPublished: false
        };

      const updated = await BuilderPortfolio.findOneAndUpdate(
        { _id: req.builder.id, isActive: true },
        { $set: updateFields },
        { new: true, runValidators: true }
      );

      return res.json({
        portfolio: publicPortfolio(updated),
        summary: {
          profession: extracted.profession,
          professionLabel: extracted.professionLabel,
          industry: extracted.industry,
          experienceLevel: extracted.experienceLevel,
          themePreset: extracted.themePreset,
          extractedCounts: {
            skills: extracted.skills.length,
            experience: extracted.experience.length,
            projects: extracted.projects.length,
            education: extracted.education.length,
            certifications: extracted.certifications.length,
            achievements: extracted.achievements.length
          }
        }
      });
    } catch (error) {
      if (error.message && /PDF|DOCX|5 MB|readable text|supported/i.test(error.message)) {
        return res.status(400).json({ message: error.message });
      }
      console.error('Resume generation failed:', error.stack || error.message);
      return res.status(500).json({ message: 'Unable to analyze this resume right now. Please try another PDF or DOCX file.' });
    }
  });
});

router.get('/portfolio/:username', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const slug = normalizeUsername(req.params.username);
    if (!validateUsername(slug)) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }
    const account = await BuilderPortfolio.findOne({
      $or: [{ username: slug }, { portfolioSlug: slug }],
      isActive: true
    });
    if (!account) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }

    const viewerId = getOptionalBuilderId(req);
    const isOwner = Boolean(viewerId && account._id && account._id.toString() === viewerId);
    const publishStatus = resolvePublishStatus(account);
    const wantsPreview = req.query.mode === 'preview' && isOwner;

    if (wantsPreview || (publishStatus !== 'PUBLISHED' && isOwner)) {
      return res.json({
        ...publicPortfolio(account),
        isOwner: true,
        isPreview: true
      });
    }

    if (publishStatus !== 'PUBLISHED') {
      return res.status(404).json({ message: 'This portfolio is currently unavailable.' });
    }

    return res.json({
      ...publicPublishedPortfolio(account),
      isOwner,
      isPreview: false
    });
  } catch (error) {
    console.error('Loading public builder portfolio failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to load portfolio' });
  }
});

router.get('/portfolio/:username/seo', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const slug = normalizeUsername(req.params.username);
    if (!validateUsername(slug)) {
      return res.status(404).send('<!DOCTYPE html><html><head><title>Portfolio Not Found</title></head><body><h1>Portfolio Not Found</h1></body></html>');
    }
    const account = await BuilderPortfolio.findOne({
      $or: [{ username: slug }, { portfolioSlug: slug }],
      isActive: true
    });
    if (!account || resolvePublishStatus(account) !== 'PUBLISHED') {
      return res.status(404).send('<!DOCTYPE html><html><head><title>Portfolio Unavailable</title></head><body><h1>Portfolio Unavailable</h1></body></html>');
    }
    const snapshot = publicPublishedPortfolio(account);
    const clientBase = getClientBaseUrl(req);
    const canonicalUrl = `${clientBase}/portfolio/${snapshot.portfolioSlug || snapshot.username}`;
    const apiBase = `${req.protocol}://${req.get('host')}/api/builder`;
    const ogImageUrl = `${apiBase}/portfolio/${snapshot.username}/og-image?v=${snapshot.publishedVersion || 1}`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(buildSeoHtml(snapshot, { canonicalUrl, ogImageUrl }));
  } catch (error) {
    console.error('SEO HTML render failed:', error.stack || error.message);
    return res.status(500).send('Error rendering metadata');
  }
});

router.get('/portfolio/:username/og-image', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const slug = normalizeUsername(req.params.username);
    if (!validateUsername(slug)) return res.status(404).end();
    const account = await BuilderPortfolio.findOne({
      $or: [{ username: slug }, { portfolioSlug: slug }],
      isActive: true
    });
    if (!account || resolvePublishStatus(account) !== 'PUBLISHED') {
      return res.status(404).end();
    }
    const snapshot = publicPublishedPortfolio(account);
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    return res.send(buildOgSvg(snapshot));
  } catch (error) {
    console.error('OG image render failed:', error.stack || error.message);
    return res.status(500).end();
  }
});

router.get('/portfolio/:username/resume', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const slug = normalizeUsername(req.params.username);
    if (!validateUsername(slug)) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    const account = await BuilderPortfolio.findOne({
      $or: [{ username: slug }, { portfolioSlug: slug }],
      isActive: true
    });
    if (!account || !account.resumeFile?.originalName) {
      return res.status(404).json({ message: 'Resume download is not available' });
    }

    const viewerId = getOptionalBuilderId(req);
    const isOwner = Boolean(viewerId && account._id && account._id.toString() === viewerId);
    const publishStatus = resolvePublishStatus(account);
    const visibleSnapshot = publishStatus === 'PUBLISHED'
      ? account.publishedData
      : account.draftData;
    const allowPublicDownload = visibleSnapshot?.allowResumeDownload !== undefined
      ? visibleSnapshot.allowResumeDownload !== false
      : account.allowResumeDownload !== false;

    if (!isOwner && (publishStatus !== 'PUBLISHED' || !allowPublicDownload)) {
      return res.status(404).json({ message: 'Resume download is not available' });
    }

    const safeFileName = String(visibleSnapshot?.resumeFileName || account.resumeFile.originalName || `${slug}-resume.pdf`)
      .replace(/[^\w.\- ()]/g, '_');

    const versionId = visibleSnapshot?.resumeFileVersionId;
    const storedFile = versionId
      ? await BuilderResumeVersion.findOne({ _id: versionId, portfolioId: account._id }).select('+data')
      : await BuilderResumeFile.findOne({ portfolioId: account._id }).select('+data');
    if (storedFile && storedFile.data) {
      res.setHeader('Content-Type', storedFile.mimeType || 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(storedFile.data);
    }

    // Legacy fallback: local disk file (for pre-MongoDB uploads)
    const storedName = account.resumeFile.storedName;
    if (storedName && /^[a-f0-9]+\.(pdf|docx)$/i.test(storedName)) {
      const resolvedPath = path.resolve(BUILDER_UPLOADS_DIR, storedName);
      if (resolvedPath.startsWith(BUILDER_UPLOADS_DIR) && fs.existsSync(resolvedPath)) {
        res.setHeader('Content-Type', account.resumeFile.mimeType || 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
        return res.sendFile(resolvedPath);
      }
    }

    return res.status(404).json({ message: 'Resume file not found' });
  } catch (error) {
    console.error('Downloading builder resume failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to download resume' });
  }
});

module.exports = router;
