const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const BuilderPortfolio = require('../models/BuilderPortfolio');
const builderAuthMiddleware = require('../middleware/builderAuthMiddleware');
const {
  builderSigningSecret,
  comparePassword,
  hashPassword,
  normalizeUsername,
  publicPortfolio,
  sanitizePortfolioUpdate,
  validateUsername
} = require('../utils/portfolioBuilder');
const {
  MAX_FILE_BYTES,
  extractTextFromResume,
  parseResumeText
} = require('../utils/resumeParser');

const router = express.Router();

const BUILDER_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/builder-resumes');

const ensureUploadsDir = () => {
  fs.mkdirSync(BUILDER_UPLOADS_DIR, { recursive: true });
};

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 }
});

const createToken = (account) => jwt.sign(
  { id: account._id.toString(), scope: 'portfolio-builder' },
  builderSigningSecret(),
  { expiresIn: '7d' }
);

const accountResponse = (account) => ({
  id: account._id.toString(),
  username: account.username,
  name: account.name,
  hasGeneratedPortfolio: Boolean(account.hasGeneratedPortfolio),
  isPublished: account.isPublished !== false
});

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
      email,
      password: hashPassword(password),
      hasGeneratedPortfolio: false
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
    const account = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!account) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }
    return res.json(publicPortfolio(account));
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
  const allowed = {};
  if (Object.hasOwn(body, 'allowResumeDownload')) {
    if (typeof body.allowResumeDownload !== 'boolean') {
      return res.status(400).json({ message: 'allowResumeDownload must be a boolean' });
    }
    allowed.allowResumeDownload = body.allowResumeDownload;
  }
  if (Object.hasOwn(body, 'isPublished')) {
    if (typeof body.isPublished !== 'boolean') {
      return res.status(400).json({ message: 'isPublished must be a boolean' });
    }
    allowed.isPublished = body.isPublished;
    if (body.isPublished) {
      allowed.publishedAt = new Date();
    }
  }
  if (Object.hasOwn(body, 'themePreset')) {
    try {
      const sanitized = sanitizePortfolioUpdate({ themePreset: body.themePreset });
      allowed.themePreset = sanitized.themePreset;
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }
  if (Object.keys(allowed).length === 0) {
    return res.status(400).json({ message: 'No valid settings provided' });
  }

  try {
    const account = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true },
      { $set: allowed },
      { new: true, runValidators: true }
    );
    if (!account) {
      return res.status(404).json({ message: 'Portfolio account not found' });
    }
    return res.json(publicPortfolio(account));
  } catch (error) {
    console.error('Updating builder settings failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to update settings' });
  }
});

router.post('/me/publish', builderAuthMiddleware, async (req, res) => {
  try {
    const account = await BuilderPortfolio.findOneAndUpdate(
      { _id: req.builder.id, isActive: true, hasGeneratedPortfolio: true },
      { $set: { isPublished: true, publishedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!account) {
      return res.status(404).json({ message: 'Please generate your portfolio before publishing.' });
    }
    return res.json({
      portfolio: { ...publicPortfolio(account), isOwner: true }
    });
  } catch (error) {
    console.error('Publishing builder portfolio failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to publish portfolio' });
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

      // Store the resume safely with a random name under builder-resumes/
      ensureUploadsDir();
      const extension = fileType === 'docx' ? '.docx' : '.pdf';
      const storedName = `${crypto.randomBytes(20).toString('hex')}${extension}`;
      const targetPath = path.resolve(BUILDER_UPLOADS_DIR, storedName);
      fs.writeFileSync(targetPath, req.file.buffer);

      // Remove previous stored file if one existed
      const oldStoredName = account.resumeFile?.storedName;
      if (oldStoredName && /^[a-f0-9]+\.(pdf|docx)$/i.test(oldStoredName)) {
        const oldPath = path.resolve(BUILDER_UPLOADS_DIR, oldStoredName);
        if (oldPath.startsWith(BUILDER_UPLOADS_DIR) && fs.existsSync(oldPath)) {
          fs.unlink(oldPath, () => {});
        }
      }

      const updateFields = {
        ...extracted,
        allowResumeDownload,
        resumeFile: {
          originalName: String(req.file.originalname || `resume${extension}`).slice(0, 180),
          storedName,
          mimeType: fileType === 'docx'
            ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            : 'application/pdf',
          size: req.file.size,
          uploadedAt: new Date()
        },
        hasGeneratedPortfolio: true,
        generatedAt: new Date(),
        // Start newly generated portfolios as private drafts until the user approves & publishes
        isPublished: account.hasGeneratedPortfolio ? account.isPublished !== false : false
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
  try {
    const username = normalizeUsername(req.params.username);
    if (!validateUsername(username)) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }
    const account = await BuilderPortfolio.findOne({ username, isActive: true });
    if (!account) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }

    const viewerId = getOptionalBuilderId(req);
    const isOwner = Boolean(viewerId && account._id && account._id.toString() === viewerId);

    if (account.isPublished === false && !isOwner) {
      return res.status(404).json({ message: 'This portfolio is currently a private draft.' });
    }

    return res.json({ ...publicPortfolio(account), isOwner });
  } catch (error) {
    console.error('Loading public builder portfolio failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to load portfolio' });
  }
});

router.get('/portfolio/:username/resume', async (req, res) => {
  try {
    const username = normalizeUsername(req.params.username);
    if (!validateUsername(username)) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    const account = await BuilderPortfolio.findOne({ username, isActive: true });
    if (!account || account.allowResumeDownload === false || !account.resumeFile?.storedName) {
      return res.status(404).json({ message: 'Resume download is not available' });
    }

    const viewerId = getOptionalBuilderId(req);
    const isOwner = Boolean(viewerId && account._id && account._id.toString() === viewerId);
    if (account.isPublished === false && !isOwner) {
      return res.status(404).json({ message: 'Resume download is not available' });
    }

    const storedName = account.resumeFile.storedName;
    if (!/^[a-f0-9]+\.(pdf|docx)$/i.test(storedName)) {
      return res.status(404).json({ message: 'Resume file not found' });
    }

    const resolvedPath = path.resolve(BUILDER_UPLOADS_DIR, storedName);
    if (!resolvedPath.startsWith(BUILDER_UPLOADS_DIR) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ message: 'Resume file not found' });
    }

    const safeFileName = String(account.resumeFile.originalName || `${username}-resume.pdf`)
      .replace(/[^\w.\- ()]/g, '_');

    res.setHeader('Content-Type', account.resumeFile.mimeType || 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
    return res.sendFile(resolvedPath);
  } catch (error) {
    console.error('Downloading builder resume failed:', error.stack || error.message);
    return res.status(500).json({ message: 'Failed to download resume' });
  }
});

module.exports = router;
