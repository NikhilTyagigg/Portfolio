const crypto = require('node:crypto');

const maximumLengths = {
  name: 80,
  headline: 140,
  bio: 2000,
  location: 120,
  contactEmail: 254,
  phone: 40,
  profilePicture: 500,
  website: 500,
  github: 500,
  linkedin: 500,
  themePreset: 60,
  templateId: 60,
  templateVersion: 24
};

const VALID_THEME_PRESETS = new Set([
  'software_engineer',
  'data_analyst',
  'ui_ux_designer',
  'mechanical_engineer',
  'marketing_professional',
  'finance_professional',
  'student_fresher',
  'general'
]);

const RESERVED_USERNAMES = new Set([
  'admin', 'api', 'app', 'auth', 'builder', 'dashboard', 'login', 'logout',
  'register', 'signup', 'signin', 'upload', 'portfolio', 'portfolios',
  'about', 'contact', 'education', 'experience', 'skills', 'projects',
  'resume', 'github', 'settings', 'profile', 'help', 'support', 'terms',
  'privacy', 'static', 'assets', 'public', 'root', 'system', 'www', 'mail',
  'blog', 'docs', 'status', 'health', 'vercel', 'render', 'nikhil', 'nikhiltyagi'
]);

const THEME_PALETTES = {
  software_engineer: { name: 'Code Architecture', accent: '#2563eb', accent2: '#06b6d4', bg: '#f4f8ff', ink: '#0b1220' },
  data_analyst: { name: 'Signal Intelligence', accent: '#0d9488', accent2: '#4f46e5', bg: '#f3fbf9', ink: '#071a18' },
  ui_ux_designer: { name: 'Gallery Atelier', accent: '#e11d48', accent2: '#7c3aed', bg: '#fffaf7', ink: '#1a1017' },
  mechanical_engineer: { name: 'Precision Foundry', accent: '#d97706', accent2: '#334155', bg: '#f5f6f8', ink: '#0f172a' },
  marketing_professional: { name: 'Editorial Pulse', accent: '#ea580c', accent2: '#db2777', bg: '#fff9f5', ink: '#1f120b' },
  finance_professional: { name: 'Capital Reserve', accent: '#1e3a8a', accent2: '#b45309', bg: '#f7f8fb', ink: '#0d1526' },
  student_fresher: { name: 'Horizon Launch', accent: '#4f46e5', accent2: '#10b981', bg: '#f4f9ff', ink: '#0f172a' },
  general: { name: 'Crystal Studio', accent: '#2563eb', accent2: '#6366f1', bg: '#f7f9fc', ink: '#0f172a' }
};

const DEFAULT_ANIMATION_CONFIG = {
  splashEnabled: true,
  scrollAnimations: true,
  parallaxIntensity: 1,
  sceneEnabled: true
};

const recordFields = {
  projects: {
    limit: 20,
    fields: { title: 120, description: 1000, url: 500 },
    lists: { techStack: 20 }
  },
  experience: {
    limit: 20,
    fields: { role: 120, company: 120, period: 80, description: 1500 }
  },
  education: {
    limit: 20,
    fields: { degree: 160, institution: 160, period: 80, details: 1000 }
  },
  certifications: {
    limit: 20,
    fields: { name: 160, issuer: 120, year: 40 }
  },
  otherLinks: {
    limit: 12,
    fields: { label: 60, url: 500 }
  }
};

const text = (value, field, limit) => {
  if (typeof value !== 'string') {
    throw new TypeError(`${field} must be text`);
  }
  const normalized = value.trim();
  if (normalized.length > limit) {
    throw new TypeError(`${field} must be ${limit} characters or fewer`);
  }
  return normalized;
};

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const safeHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return '';
  try {
    const parsed = new URL(value.trim());
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
};

const normalizeUsername = (username) => {
  if (typeof username !== 'string') return '';
  return username.trim().toLowerCase();
};

const validateUsername = (username) => /^[a-z0-9_-]{3,30}$/.test(username);

const isReservedUsername = (username) => RESERVED_USERNAMES.has(normalizeUsername(username));

const requiredFieldFor = (field) => {
  if (field === 'projects') return 'title';
  if (field === 'experience') return 'role';
  if (field === 'education') return 'degree';
  if (field === 'certifications') return 'name';
  return 'label';
};

const sanitizeRecords = (records, field, rules) => {
  if (!Array.isArray(records) || records.length > rules.limit) {
    throw new TypeError(`${field} must contain no more than ${rules.limit} entries`);
  }
  return records.map((record, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new TypeError(`${field}[${index}] must be an object`);
    }
    const allowedFields = Object.keys(rules.fields);
    const allowedLists = Object.keys(rules.lists || {});
    if (Object.keys(record).some((key) => !allowedFields.includes(key) && !allowedLists.includes(key))) {
      throw new TypeError(`${field}[${index}] contains unsupported fields`);
    }

    const sanitized = {};
    for (const [key, limit] of Object.entries(rules.fields)) {
      if (Object.hasOwn(record, key)) {
        sanitized[key] = text(record[key], `${field}[${index}].${key}`, limit);
      }
    }
    for (const [key, limit] of Object.entries(rules.lists || {})) {
      if (!Object.hasOwn(record, key)) continue;
      if (!Array.isArray(record[key]) || record[key].length > limit) {
        throw new TypeError(`${field}[${index}].${key} must contain no more than ${limit} entries`);
      }
      sanitized[key] = record[key].map((item, itemIndex) => text(item, `${field}[${index}].${key}[${itemIndex}]`, 60));
    }
    if (!sanitized[rules.required]) {
      throw new TypeError(`${field}[${index}].${rules.required} is required`);
    }
    return sanitized;
  });
};

const sanitizeHexColor = (value, field) => {
  const str = text(value, field, 20);
  if (!/^#[0-9a-f]{3,8}$/i.test(str)) {
    throw new TypeError(`${field} must be a valid hex color`);
  }
  return str;
};

const sanitizeThemeConfiguration = (input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('themeConfiguration must be an object');
  }
  const allowed = ['accent', 'accent2', 'bg', 'ink', 'templateName'];
  if (Object.keys(input).some((k) => !allowed.includes(k))) {
    throw new TypeError('themeConfiguration contains unsupported fields');
  }
  const out = {};
  if (Object.hasOwn(input, 'accent')) out.accent = sanitizeHexColor(input.accent, 'themeConfiguration.accent');
  if (Object.hasOwn(input, 'accent2')) out.accent2 = sanitizeHexColor(input.accent2, 'themeConfiguration.accent2');
  if (Object.hasOwn(input, 'bg')) out.bg = sanitizeHexColor(input.bg, 'themeConfiguration.bg');
  if (Object.hasOwn(input, 'ink')) out.ink = sanitizeHexColor(input.ink, 'themeConfiguration.ink');
  if (Object.hasOwn(input, 'templateName')) out.templateName = text(input.templateName, 'themeConfiguration.templateName', 60);
  return out;
};

const sanitizeAnimationConfiguration = (input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('animationConfiguration must be an object');
  }
  const allowed = ['splashEnabled', 'scrollAnimations', 'parallaxIntensity', 'sceneEnabled'];
  if (Object.keys(input).some((k) => !allowed.includes(k))) {
    throw new TypeError('animationConfiguration contains unsupported fields');
  }
  const out = {};
  for (const key of ['splashEnabled', 'scrollAnimations', 'sceneEnabled']) {
    if (Object.hasOwn(input, key)) {
      if (typeof input[key] !== 'boolean') {
        throw new TypeError(`animationConfiguration.${key} must be a boolean`);
      }
      out[key] = input[key];
    }
  }
  if (Object.hasOwn(input, 'parallaxIntensity')) {
    const val = Number(input.parallaxIntensity);
    if (!Number.isFinite(val) || val < 0 || val > 2) {
      throw new TypeError('animationConfiguration.parallaxIntensity must be between 0 and 2');
    }
    out.parallaxIntensity = val;
  }
  return out;
};

const sanitizePortfolioUpdate = (input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Portfolio updates must be an object');
  }

  const allowedFields = [
    ...Object.keys(maximumLengths),
    'skills',
    'achievements',
    'allowResumeDownload',
    'allowIndexing',
    'isPublished',
    'themeConfiguration',
    'animationConfiguration',
    ...Object.keys(recordFields)
  ];
  if (Object.keys(input).some((key) => !allowedFields.includes(key))) {
    throw new TypeError('Portfolio update contains unsupported fields');
  }

  const updates = {};
  for (const [key, limit] of Object.entries(maximumLengths)) {
    if (Object.hasOwn(input, key)) {
      updates[key] = text(input[key], key, limit);
    }
  }
  if (Object.hasOwn(updates, 'name') && !updates.name) {
    throw new TypeError('name cannot be empty');
  }
  if (Object.hasOwn(updates, 'profilePicture') && updates.profilePicture && !safeHttpUrl(updates.profilePicture)) {
    throw new TypeError('profilePicture must be a valid http or https URL');
  }
  if (Object.hasOwn(updates, 'themePreset') && !VALID_THEME_PRESETS.has(updates.themePreset)) {
    throw new TypeError('themePreset is invalid');
  }
  if (Object.hasOwn(updates, 'templateId') && !VALID_THEME_PRESETS.has(updates.templateId)) {
    throw new TypeError('templateId is invalid');
  }
  if (Object.hasOwn(input, 'themeConfiguration')) {
    updates.themeConfiguration = sanitizeThemeConfiguration(input.themeConfiguration);
  }
  if (Object.hasOwn(input, 'animationConfiguration')) {
    updates.animationConfiguration = sanitizeAnimationConfiguration(input.animationConfiguration);
  }
  for (const boolKey of ['allowResumeDownload', 'allowIndexing', 'isPublished']) {
    if (Object.hasOwn(input, boolKey)) {
      if (typeof input[boolKey] !== 'boolean') {
        throw new TypeError(`${boolKey} must be a boolean`);
      }
      updates[boolKey] = input[boolKey];
    }
  }
  if (Object.hasOwn(input, 'skills')) {
    if (!Array.isArray(input.skills) || input.skills.length > 30) {
      throw new TypeError('skills must contain no more than 30 entries');
    }
    updates.skills = input.skills.map((skill, index) => text(skill, `skills[${index}]`, 60));
  }
  if (Object.hasOwn(input, 'achievements')) {
    if (!Array.isArray(input.achievements) || input.achievements.length > 20) {
      throw new TypeError('achievements must contain no more than 20 entries');
    }
    updates.achievements = input.achievements.map((item, index) => text(item, `achievements[${index}]`, 300));
  }
  for (const [field, rules] of Object.entries(recordFields)) {
    if (Object.hasOwn(input, field)) {
      updates[field] = sanitizeRecords(input[field], field, {
        ...rules,
        required: requiredFieldFor(field)
      });
    }
  }
  return updates;
};

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
};

const comparePassword = (password, storedHash) => {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash || !/^[a-f\d]{128}$/i.test(hash)) return false;
  const derivedHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), derivedHash);
};

const builderSigningSecret = () => crypto
  .createHmac('sha256', process.env.JWT_SECRET || 'portfolio-secret')
  .update('portfolio-builder-token-v1')
  .digest();

const resolvePublishStatus = (portfolio) => {
  if (!portfolio) return 'DRAFT';
  if (portfolio.publishStatus === 'PUBLISHED' || portfolio.publishStatus === 'DRAFT' || portfolio.publishStatus === 'UNPUBLISHED') {
    return portfolio.publishStatus;
  }
  // Legacy records without an explicit unpublished marker remain public.
  return portfolio.isPublished === false ? 'DRAFT' : 'PUBLISHED';
};

const computeHasResumeDownload = (portfolio, overrides = {}) => {
  const allowDownload = Object.hasOwn(overrides, 'allowResumeDownload')
    ? overrides.allowResumeDownload !== false
    : portfolio.allowResumeDownload !== false;
  const hasFile = Boolean(
    portfolio.resumeFile
    && (portfolio.resumeFile.storedName || portfolio.resumeFile.storage === 'mongodb' || portfolio.resumeFile.originalName)
  );
  return allowDownload && hasFile;
};

const buildThemeConfiguration = (templateId, existing = {}) => {
  const palette = THEME_PALETTES[templateId] || THEME_PALETTES.general;
  return {
    templateName: existing?.templateName || palette.name,
    accent: existing?.accent || palette.accent,
    accent2: existing?.accent2 || palette.accent2,
    bg: existing?.bg || palette.bg,
    ink: existing?.ink || palette.ink
  };
};

const buildPortfolioSnapshot = (portfolio, overrides = {}) => {
  const source = { ...portfolio, ...overrides };
  const templateId = source.templateId || source.themePreset || 'general';
  const hasResumeDownload = computeHasResumeDownload(portfolio, source);

  return {
    name: source.name || '',
    username: source.username || '',
    portfolioSlug: source.portfolioSlug || source.username || '',
    headline: source.headline || '',
    bio: source.bio || '',
    location: source.location || '',
    contactEmail: source.contactEmail || '',
    phone: source.phone || '',
    profilePicture: safeHttpUrl(source.profilePicture) || '',
    website: source.website || '',
    github: source.github || '',
    linkedin: source.linkedin || '',
    otherLinks: Array.isArray(source.otherLinks) ? source.otherLinks : [],
    skills: Array.isArray(source.skills) ? source.skills : [],
    projects: Array.isArray(source.projects) ? source.projects : [],
    experience: Array.isArray(source.experience) ? source.experience : [],
    education: Array.isArray(source.education) ? source.education : [],
    certifications: Array.isArray(source.certifications) ? source.certifications : [],
    achievements: Array.isArray(source.achievements) ? source.achievements : [],
    profession: source.profession || 'general',
    professionLabel: source.professionLabel || 'Professional',
    industry: source.industry || '',
    experienceLevel: source.experienceLevel || '',
    primaryExpertise: source.primaryExpertise || '',
    themePreset: templateId,
    templateId,
    templateVersion: source.templateVersion || '1.0.0',
    themeConfiguration: buildThemeConfiguration(templateId, source.themeConfiguration),
    animationConfiguration: { ...DEFAULT_ANIMATION_CONFIG, ...(source.animationConfiguration || {}) },
    allowResumeDownload: source.allowResumeDownload !== false,
    allowIndexing: source.allowIndexing !== false,
    hasResumeDownload,
    resumeFileName: hasResumeDownload
      ? (source.resumeFileName || source.resumeFile?.originalName || portfolio.resumeFile?.originalName || 'resume.pdf')
      : '',
    resumeFileVersionId: source.resumeFileVersionId || source.resumeFile?.versionId || ''
  };
};

const validatePortfolioForPublish = (snapshot) => {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('Portfolio data is missing. Please upload your resume first.');
  }
  if (!snapshot.name || !String(snapshot.name).trim()) {
    throw new Error('Portfolio must include a full name before publishing.');
  }
  if (!validateUsername(snapshot.username || '')) {
    throw new Error('Portfolio must have a valid unique username before publishing.');
  }
  const hasContent = Boolean(
    snapshot.bio
    || (snapshot.skills && snapshot.skills.length > 0)
    || (snapshot.projects && snapshot.projects.length > 0)
    || (snapshot.experience && snapshot.experience.length > 0)
    || (snapshot.education && snapshot.education.length > 0)
  );
  if (!hasContent) {
    throw new Error('Please upload a resume or add portfolio content before publishing.');
  }
};

const publicPortfolio = (portfolio) => {
  const publishStatus = resolvePublishStatus(portfolio);
  const isPublished = publishStatus === 'PUBLISHED';
  const sourceDoc = typeof portfolio.toObject === 'function' ? portfolio.toObject() : portfolio;
  const effectiveSource = sourceDoc.draftData && typeof sourceDoc.draftData === 'object'
    ? { ...sourceDoc, ...sourceDoc.draftData }
    : sourceDoc;
  const snapshot = buildPortfolioSnapshot(sourceDoc, effectiveSource);

  const publicSnapshot = { ...snapshot };
  delete publicSnapshot.resumeFileVersionId;
  return {
    ...publicSnapshot,
    hasGeneratedPortfolio: Boolean(sourceDoc.hasGeneratedPortfolio),
    hasUnpublishedChanges: Boolean(sourceDoc.hasUnpublishedChanges),
    generatedAt: sourceDoc.generatedAt || null,
    publishStatus,
    isPublished,
    publishedVersion: Number(sourceDoc.publishedVersion || 0),
    publishedAt: sourceDoc.publishedAt || null,
    updatedAt: sourceDoc.updatedAt || null
  };
};

const publicPublishedPortfolio = (portfolio) => {
  const sourceDoc = typeof portfolio.toObject === 'function' ? portfolio.toObject() : portfolio;
  const publishStatus = resolvePublishStatus(sourceDoc);
  const baseData = sourceDoc.publishedData && typeof sourceDoc.publishedData === 'object'
    ? { ...sourceDoc, ...sourceDoc.publishedData }
    : sourceDoc;
  const snapshot = buildPortfolioSnapshot(sourceDoc, baseData);

  const publicSnapshot = { ...snapshot };
  delete publicSnapshot.resumeFileVersionId;
  return {
    ...publicSnapshot,
    publishStatus,
    isPublished: publishStatus === 'PUBLISHED',
    publishedVersion: Number(sourceDoc.publishedVersion || 0),
    publishedAt: sourceDoc.publishedAt || null,
    updatedAt: sourceDoc.updatedAt || null
  };
};

const getInitials = (name) => {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'PF';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

const buildOgSvg = (snapshot) => {
  const palette = THEME_PALETTES[snapshot.templateId || snapshot.themePreset] || THEME_PALETTES.general;
  const accent = snapshot.themeConfiguration?.accent || palette.accent;
  const accent2 = snapshot.themeConfiguration?.accent2 || palette.accent2;
  const bg = snapshot.themeConfiguration?.bg || palette.bg;
  const ink = snapshot.themeConfiguration?.ink || palette.ink;
  const initials = escapeHtml(getInitials(snapshot.name));
  const name = escapeHtml((snapshot.name || 'Portfolio').slice(0, 40));
  const headline = escapeHtml((snapshot.headline || snapshot.professionLabel || 'Portfolio').slice(0, 62));
  const expertise = escapeHtml((snapshot.skills || []).slice(0, 4).join('  ·  ').slice(0, 74));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${escapeHtml(accent)}"/>
      <stop offset="100%" stop-color="${escapeHtml(accent2)}"/>
    </linearGradient>
    <radialGradient id="glow1" cx="80%" cy="20%" r="55%">
      <stop offset="0%" stop-color="${escapeHtml(accent)}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${escapeHtml(bg)}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="18%" cy="85%" r="50%">
      <stop offset="0%" stop-color="${escapeHtml(accent2)}" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="${escapeHtml(bg)}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${escapeHtml(bg)}"/>
  <rect width="1200" height="630" fill="url(#glow1)"/>
  <rect width="1200" height="630" fill="url(#glow2)"/>
  <rect x="64" y="64" width="1072" height="502" rx="40" fill="#ffffff" fill-opacity="0.82" stroke="${escapeHtml(accent)}" stroke-opacity="0.18" stroke-width="2"/>
  <rect x="120" y="132" width="112" height="112" rx="28" fill="url(#accent)"/>
  <text x="176" y="206" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="46" font-weight="800" fill="#ffffff">${initials}</text>
  <text x="120" y="328" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="68" font-weight="900" fill="${escapeHtml(ink)}">${name}</text>
  <text x="120" y="392" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="34" font-weight="600" fill="${escapeHtml(accent)}">${headline}</text>
  ${expertise ? `<text x="120" y="470" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="22" font-weight="500" fill="#475569">${expertise}</text>` : ''}
  <text x="1080" y="516" text-anchor="end" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="20" font-weight="600" fill="#64748b">/portfolio/${escapeHtml(snapshot.username)}</text>
</svg>`;
};

const buildSeoHtml = (snapshot, { canonicalUrl, ogImageUrl }) => {
  const title = `${snapshot.name} — ${snapshot.headline || snapshot.professionLabel || '3D Portfolio'}`;
  const description = (snapshot.bio || `${snapshot.name} — ${snapshot.headline || snapshot.professionLabel}. Explore projects, skills, and experience.`).slice(0, 160);
  const robots = snapshot.allowIndexing !== false ? 'index, follow' : 'noindex, nofollow';
  const initials = getInitials(snapshot.name);
  const palette = THEME_PALETTES[snapshot.templateId || snapshot.themePreset] || THEME_PALETTES.general;
  const accent = snapshot.themeConfiguration?.accent || palette.accent;
  const faviconSvg = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${accent}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="26" fill="#fff">${initials}</text></svg>`)}`;

  const sameAs = [snapshot.github, snapshot.linkedin, snapshot.website, ...(snapshot.otherLinks || []).map((l) => l.url)]
    .map(safeHttpUrl)
    .filter(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: snapshot.name,
    jobTitle: snapshot.headline || snapshot.professionLabel,
    description,
    url: canonicalUrl,
    ...(snapshot.contactEmail ? { email: `mailto:${snapshot.contactEmail}` } : {}),
    ...(snapshot.location ? { address: { '@type': 'PostalAddress', addressLocality: snapshot.location } } : {}),
    ...(snapshot.skills?.length ? { knowsAbout: snapshot.skills.slice(0, 15) } : {}),
    ...(sameAs.length ? { sameAs } : {})
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="${robots}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="${faviconSvg}" />
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body style="font-family:Inter,Arial,sans-serif;max-width:780px;margin:0 auto;padding:40px 20px;color:#0f172a;background:${escapeHtml(palette.bg)}">
  <header>
    <h1>${escapeHtml(snapshot.name)}</h1>
    <p><strong>${escapeHtml(snapshot.headline || snapshot.professionLabel)}</strong></p>
    ${snapshot.location ? `<p>${escapeHtml(snapshot.location)}</p>` : ''}
    ${snapshot.bio ? `<p>${escapeHtml(snapshot.bio)}</p>` : ''}
    <p><a href="${escapeHtml(canonicalUrl)}">Open Interactive 3D Portfolio →</a></p>
  </header>
  ${snapshot.skills?.length ? `<section><h2>Skills</h2><p>${escapeHtml(snapshot.skills.join(', '))}</p></section>` : ''}
  ${snapshot.experience?.length ? `<section><h2>Experience</h2>${snapshot.experience.map((e) => `<article><h3>${escapeHtml(e.role)} ${e.company ? `— ${escapeHtml(e.company)}` : ''}</h3><p>${escapeHtml(e.period || '')}</p><p>${escapeHtml(e.description || '')}</p></article>`).join('')}</section>` : ''}
  ${snapshot.projects?.length ? `<section><h2>Projects</h2>${snapshot.projects.map((p) => `<article><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.description || '')}</p></article>`).join('')}</section>` : ''}
  ${snapshot.education?.length ? `<section><h2>Education</h2>${snapshot.education.map((e) => `<article><h3>${escapeHtml(e.degree)}</h3><p>${escapeHtml(e.institution || '')} ${escapeHtml(e.period || '')}</p></article>`).join('')}</section>` : ''}
</body>
</html>`;
};

module.exports = {
  DEFAULT_ANIMATION_CONFIG,
  RESERVED_USERNAMES,
  THEME_PALETTES,
  VALID_THEME_PRESETS,
  buildOgSvg,
  buildPortfolioSnapshot,
  buildSeoHtml,
  buildThemeConfiguration,
  builderSigningSecret,
  comparePassword,
  getInitials,
  hashPassword,
  isReservedUsername,
  normalizeUsername,
  publicPortfolio,
  publicPublishedPortfolio,
  resolvePublishStatus,
  sanitizePortfolioUpdate,
  validatePortfolioForPublish,
  validateUsername
};
