const crypto = require('node:crypto');

const maximumLengths = {
  name: 80,
  headline: 140,
  bio: 2000,
  location: 120,
  contactEmail: 254,
  phone: 40,
  website: 500,
  github: 500,
  linkedin: 500,
  themePreset: 60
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

const normalizeUsername = (username) => {
  if (typeof username !== 'string') return '';
  return username.trim().toLowerCase();
};

const validateUsername = (username) => /^[a-z0-9_-]{3,30}$/.test(username);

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

const sanitizePortfolioUpdate = (input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Portfolio updates must be an object');
  }

  const allowedFields = [
    ...Object.keys(maximumLengths),
    'skills',
    'achievements',
    'allowResumeDownload',
    'isPublished',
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
  if (Object.hasOwn(updates, 'themePreset') && !VALID_THEME_PRESETS.has(updates.themePreset)) {
    throw new TypeError('themePreset is invalid');
  }
  if (Object.hasOwn(input, 'allowResumeDownload')) {
    if (typeof input.allowResumeDownload !== 'boolean') {
      throw new TypeError('allowResumeDownload must be a boolean');
    }
    updates.allowResumeDownload = input.allowResumeDownload;
  }
  if (Object.hasOwn(input, 'isPublished')) {
    if (typeof input.isPublished !== 'boolean') {
      throw new TypeError('isPublished must be a boolean');
    }
    updates.isPublished = input.isPublished;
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

const computeHasResumeDownload = (portfolio) => Boolean(
  portfolio.allowResumeDownload !== false
  && portfolio.resumeFile
  && portfolio.resumeFile.storedName
);

const publicPortfolio = (portfolio) => {
  const hasResumeDownload = computeHasResumeDownload(portfolio);
  return {
    name: portfolio.name,
    username: portfolio.username,
    headline: portfolio.headline || '',
    bio: portfolio.bio || '',
    location: portfolio.location || '',
    contactEmail: portfolio.contactEmail || '',
    phone: portfolio.phone || '',
    website: portfolio.website || '',
    github: portfolio.github || '',
    linkedin: portfolio.linkedin || '',
    otherLinks: portfolio.otherLinks || [],
    skills: portfolio.skills || [],
    projects: portfolio.projects || [],
    experience: portfolio.experience || [],
    education: portfolio.education || [],
    certifications: portfolio.certifications || [],
    achievements: portfolio.achievements || [],
    profession: portfolio.profession || 'general',
    professionLabel: portfolio.professionLabel || 'Professional',
    industry: portfolio.industry || '',
    experienceLevel: portfolio.experienceLevel || '',
    primaryExpertise: portfolio.primaryExpertise || '',
    themePreset: portfolio.themePreset || 'general',
    allowResumeDownload: portfolio.allowResumeDownload !== false,
    hasResumeDownload,
    resumeFileName: hasResumeDownload ? (portfolio.resumeFile?.originalName || 'resume.pdf') : '',
    hasGeneratedPortfolio: Boolean(portfolio.hasGeneratedPortfolio),
    generatedAt: portfolio.generatedAt || null,
    isPublished: portfolio.isPublished !== false,
    publishedAt: portfolio.publishedAt || null
  };
};

module.exports = {
  VALID_THEME_PRESETS,
  builderSigningSecret,
  comparePassword,
  hashPassword,
  normalizeUsername,
  publicPortfolio,
  sanitizePortfolioUpdate,
  validateUsername
};
