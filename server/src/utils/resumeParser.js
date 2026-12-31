const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const SECTION_PATTERNS = [
  { key: 'summary', regex: /^(professional\s+)?(summary|profile|objective|about(\s+me)?|executive\s+summary|career\s+objective|career\s+summary)$/i },
  { key: 'experience', regex: /^(work\s+|professional\s+|relevant\s+|industry\s+)?(experience|employment(\s+history)?|career\s+history|work\s+history|internships?)$/i },
  { key: 'education', regex: /^(education|academic(\s+background|\s+qualifications|\s+history)?|academics|qualifications)$/i },
  { key: 'skills', regex: /^(technical\s+|core\s+|key\s+|professional\s+|relevant\s+)?(skills|competencies|technologies|tech\s+stack|tools(\s*&\s*technologies|\s+and\s+technologies)?|proficiencies|expertise|languages\s*(&|and)\s*frameworks|skills\s*(&|and)\s*tools)$/i },
  { key: 'projects', regex: /^(key\s+|selected\s+|personal\s+|academic\s+|notable\s+|featured\s+|major\s+)?(projects|portfolio(\s+projects)?|personal\s+work)$/i },
  { key: 'certifications', regex: /^(licenses?\s*(&|and)\s*)?(certifications?|certificates?|credentials|courses?\s*(&|and)\s*certifications?|training(\s*(&|and)\s*certifications?)?)$/i },
  { key: 'achievements', regex: /^(achievements?|awards?|honors?|honours?|accomplishments?|recognition|awards?\s*(&|and)\s*(honors?|achievements?)|honors?\s*(&|and)\s*awards?)$/i },
  { key: 'contact', regex: /^(contact(\s+details|\s+information|\s+info)?|personal\s+details|links|profiles)$/i }
];

const IGNORE_SECTION_REGEX = /^(references?|declaration|interests?|hobbies|languages?|volunteer(ing)?|publications?|activities|extracurricular(\s+activities)?)$/i;

const DATE_RANGE_REGEX = /\b((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*(?:[-–—]|to)\s*((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|present|current|now|ongoing|till\s+date)\b/i;

const SINGLE_YEAR_REGEX = /\b(19|20)\d{2}\b/;

const DEGREE_REGEX = /\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?s\.?|b\.?\s?sc\.?|b\.?\s?a\.?|b\.?\s?com|b\.?\s?c\.?\s?a|b\.?\s?b\.?\s?a|b\.?\s?des|m\.?\s?tech|m\.?\s?e\.?|m\.?\s?s\.?|m\.?\s?sc\.?|m\.?\s?a\.?|m\.?\s?com|m\.?\s?c\.?\s?a|m\.?\s?b\.?\s?a|m\.?\s?des|ph\.?\s?d|bachelor(?:'s)?|master(?:'s)?|diploma|associate(?:'s)?|post\s*graduate|high\s+school|secondary\s+school|higher\s+secondary|class\s+xii|class\s+x|ssc|hsc|cbse|icse)\b/i;

const INSTITUTION_REGEX = /\b(university|college|institute|school|academy|polytechnic|iit|nit|iiit|bits|mit|stanford|harvard|coursera|udemy)\b/i;

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}/;
const URL_REGEX = /(?:https?:\/\/|www\.)[^\s<>()"',;|]+|(?:github\.com|linkedin\.com|gitlab\.com|behance\.net|dribbble\.com|kaggle\.com|leetcode\.com|medium\.com|codepen\.io|figma\.com|notion\.site|x\.com|twitter\.com)\/[a-zA-Z0-9._~:/?#[\]@!$&'*+,;=-]+/gi;

const PROFESSION_PROFILES = [
  {
    key: 'software_engineer',
    label: 'Software Engineer',
    industry: 'Technology & Software',
    themePreset: 'software_engineer',
    keywords: [
      'software engineer', 'software developer', 'full stack', 'fullstack', 'frontend', 'front-end',
      'backend', 'back-end', 'web developer', 'mobile developer', 'devops', 'cloud engineer',
      'sde', 'swe', 'sre', 'platform engineer', 'systems engineer', 'application developer',
      'javascript', 'typescript', 'python', 'java', 'c++', 'golang', 'rust', 'react', 'next.js',
      'angular', 'vue', 'node.js', 'express', 'spring boot', 'django', 'flask', 'fastapi',
      'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'google cloud', 'postgresql', 'mongodb',
      'redis', 'graphql', 'rest api', 'microservices', 'ci/cd', 'git', 'terraform', 'linux'
    ]
  },
  {
    key: 'data_analyst',
    label: 'Data Analyst',
    industry: 'Data & Analytics',
    themePreset: 'data_analyst',
    keywords: [
      'data analyst', 'data scientist', 'data engineer', 'business intelligence', 'bi analyst',
      'analytics', 'machine learning', 'ml engineer', 'ai engineer', 'statistician', 'quantitative',
      'sql', 'power bi', 'tableau', 'looker', 'bigquery', 'snowflake', 'spark', 'hadoop',
      'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'matplotlib', 'seaborn',
      'etl', 'data pipeline', 'data warehouse', 'data visualization', 'a/b testing', 'regression',
      'forecasting', 'r programming', 'excel modeling', 'kpi', 'dashboarding'
    ]
  },
  {
    key: 'ui_ux_designer',
    label: 'UI/UX Designer',
    industry: 'Design & Creative',
    themePreset: 'ui_ux_designer',
    keywords: [
      'ui/ux', 'ux designer', 'ui designer', 'product designer', 'interaction designer',
      'visual designer', 'graphic designer', 'brand designer', 'design systems', 'figma',
      'sketch', 'adobe xd', 'photoshop', 'illustrator', 'after effects', 'indesign', 'framer',
      'webflow', 'wireframing', 'prototyping', 'user research', 'usability testing',
      'information architecture', 'typography', 'visual design', 'motion design', 'dribbble', 'behance'
    ]
  },
  {
    key: 'mechanical_engineer',
    label: 'Mechanical Engineer',
    industry: 'Engineering & Manufacturing',
    themePreset: 'mechanical_engineer',
    keywords: [
      'mechanical engineer', 'design engineer', 'manufacturing engineer', 'automotive',
      'aerospace', 'robotics', 'mechatronics', 'hvac', 'cad', 'cam', 'cae', 'solidworks',
      'autocad', 'catia', 'ansys', 'creo', 'fusion 360', 'siemens nx', 'fea', 'cfd',
      'thermodynamics', 'fluid mechanics', 'gd&t', 'cnc', '3d printing', 'manufacturing',
      'prototyping', 'six sigma', 'lean manufacturing', 'matlab', 'simulink', 'plc'
    ]
  },
  {
    key: 'marketing_professional',
    label: 'Marketing Professional',
    industry: 'Marketing & Growth',
    themePreset: 'marketing_professional',
    keywords: [
      'marketing', 'digital marketing', 'brand manager', 'growth marketer', 'content strategist',
      'social media', 'seo', 'sem', 'ppc', 'copywriter', 'content writer', 'campaign',
      'email marketing', 'performance marketing', 'google analytics', 'ga4', 'hubspot',
      'mailchimp', 'meta ads', 'google ads', 'crm', 'conversion rate', 'lead generation',
      'storytelling', 'pr', 'public relations', 'market research', 'brand strategy', 'funnel'
    ]
  },
  {
    key: 'finance_professional',
    label: 'Finance Professional',
    industry: 'Finance & Accounting',
    themePreset: 'finance_professional',
    keywords: [
      'finance', 'financial analyst', 'accountant', 'chartered accountant', 'investment banking',
      'equity research', 'portfolio manager', 'risk analyst', 'auditor', 'tax', 'cpa', 'cfa',
      'financial modeling', 'valuation', 'dcf', 'bloomberg', 'sap', 'tally', 'quickbooks',
      'budgeting', 'forecasting', 'gaap', 'ifrs', 'balance sheet', 'p&l', 'mergers',
      'acquisitions', 'treasury', 'wealth management', 'compliance', 'credit analysis'
    ]
  }
];

const TECH_TOKEN_HINTS = [
  'react', 'next.js', 'nextjs', 'vue', 'angular', 'svelte', 'node.js', 'nodejs', 'express',
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'golang', 'rust', 'ruby',
  'php', 'swift', 'kotlin', 'dart', 'flutter', 'react native', 'django', 'flask', 'fastapi',
  'spring', 'spring boot', 'laravel', 'rails', 'graphql', 'rest', 'grpc', 'html', 'css',
  'tailwind', 'bootstrap', 'sass', 'mongodb', 'postgresql', 'postgres', 'mysql', 'sqlite',
  'redis', 'firebase', 'supabase', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'terraform',
  'jenkins', 'github actions', 'git', 'linux', 'tensorflow', 'pytorch', 'pandas', 'numpy',
  'scikit-learn', 'opencv', 'tableau', 'power bi', 'sql', 'bigquery', 'snowflake', 'spark',
  'kafka', 'elasticsearch', 'figma', 'sketch', 'adobe xd', 'photoshop', 'illustrator',
  'blender', 'three.js', 'webgl', 'unity', 'unreal', 'solidworks', 'autocad', 'ansys',
  'matlab', 'catia', 'hubspot', 'ga4', 'google analytics', 'seo', 'excel', 'vba', 'bloomberg',
  'sap', 'quickbooks', 'vite', 'webpack', 'prisma', 'sequelize', 'mongoose', 'redux', 'zustand'
];

const cleanText = (value) => String(value || '')
  .replace(/\u00a0/g, ' ')
  .replace(/[•▪◦‣●■◆►▸➢]/g, '- ')
  .replace(/[“”]/g, '"')
  .replace(/[‘’]/g, "'")
  .replace(/[–—]/g, '-')
  .replace(/\r\n?/g, '\n')
  .replace(/\t+/g, ' ')
  .replace(/[ ]{2,}/g, ' ')
  .trim();

const truncate = (value, max) => {
  const normalized = String(value || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= max) return normalized;
  return normalized.slice(0, max - 1).trimEnd() + '…';
};

const safeUrl = (raw) => {
  if (!raw) return '';
  let candidate = String(raw).trim().replace(/[.,;:)>\]]+$/, '');
  if (!candidate) return '';
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol)) return '';
    return parsed.href;
  } catch {
    return '';
  }
};

const validateResumeFile = (file) => {
  if (!file || !file.buffer) {
    throw new Error('Please upload a PDF or DOCX resume file.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Resume file must be 5 MB or smaller.');
  }
  const originalName = String(file.originalname || '').toLowerCase();
  const dotIndex = originalName.lastIndexOf('.');
  const extension = dotIndex >= 0 ? originalName.slice(dotIndex) : '';
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error('Only PDF and DOCX resume files are supported.');
  }

  const header = file.buffer.subarray(0, 8);
  if (extension === '.pdf') {
    const isPdf = header.subarray(0, 5).toString('ascii') === '%PDF-';
    if (!isPdf) {
      throw new Error('The uploaded file does not appear to be a valid PDF document.');
    }
    return 'pdf';
  }

  // DOCX files are ZIP archives starting with PK\x03\x04
  const isZip = header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
  if (!isZip) {
    throw new Error('The uploaded file does not appear to be a valid DOCX document.');
  }
  return 'docx';
};

const extractPdfLinks = (buffer) => {
  const links = new Set();
  const raw = buffer.toString('latin1');
  const uriRegex = /\/URI\s*\(([^)]{4,400})\)/g;
  let match;
  while ((match = uriRegex.exec(raw)) !== null) {
    const url = safeUrl(match[1].replace(/\\([()\\])/g, '$1'));
    if (url && !url.startsWith('mailto:')) links.add(url);
  }
  return [...links];
};

const extractHtmlLinks = (html) => {
  const links = new Set();
  const hrefRegex = /href=["']([^"']{4,400})["']/gi;
  let match;
  while ((match = hrefRegex.exec(html || '')) !== null) {
    const url = safeUrl(match[1]);
    if (url && !url.startsWith('mailto:')) links.add(url);
  }
  return [...links];
};

const extractTextFromResume = async (file) => {
  const fileType = validateResumeFile(file);
  if (fileType === 'pdf') {
    const parsed = await pdfParse(file.buffer);
    const text = cleanText(parsed.text || '');
    const embeddedLinks = extractPdfLinks(file.buffer);
    return { text, embeddedLinks, fileType };
  }

  const [rawResult, htmlResult] = await Promise.all([
    mammoth.extractRawText({ buffer: file.buffer }),
    mammoth.convertToHtml({ buffer: file.buffer }).catch(() => ({ value: '' }))
  ]);
  const text = cleanText(rawResult.value || '');
  const embeddedLinks = extractHtmlLinks(htmlResult.value || '');
  return { text, embeddedLinks, fileType };
};

const detectSectionKey = (line) => {
  const stripped = line.replace(/[:\-–—_|#]+$/g, '').trim();
  if (!stripped || stripped.length > 48) return null;
  if (IGNORE_SECTION_REGEX.test(stripped)) return 'ignored';
  for (const section of SECTION_PATTERNS) {
    if (section.regex.test(stripped)) {
      return section.key;
    }
  }
  return null;
};

const splitIntoSections = (text) => {
  const lines = cleanText(text)
    .split('\n')
    .map((line) => line.replace(/[ ]{2,}/g, ' ').trim())
    .filter(Boolean);

  const sections = { header: [] };
  let currentKey = 'header';

  for (const line of lines) {
    const detected = detectSectionKey(line);
    if (detected) {
      currentKey = detected;
      if (!sections[currentKey]) sections[currentKey] = [];
      continue;
    }
    if (currentKey === 'ignored') continue;
    if (!sections[currentKey]) sections[currentKey] = [];
    sections[currentKey].push(line);
  }

  return { lines, sections };
};

const extractLinks = (text, embeddedLinks = []) => {
  const allUrls = new Set();
  for (const link of embeddedLinks) {
    const valid = safeUrl(link);
    if (valid) allUrls.add(valid);
  }
  const matches = String(text || '').match(URL_REGEX) || [];
  for (const raw of matches) {
    const valid = safeUrl(raw);
    if (valid) allUrls.add(valid);
  }

  let github = '';
  let linkedin = '';
  let website = '';
  const otherLinks = [];

  for (const url of allUrls) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      continue;
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('github.com') && !github) {
      github = url;
    } else if (host.includes('linkedin.com') && !linkedin) {
      linkedin = url;
    } else if (['behance.net', 'dribbble.com', 'kaggle.com', 'leetcode.com', 'medium.com', 'codepen.io', 'figma.com', 'gitlab.com', 'twitter.com', 'x.com', 'youtube.com', 'notion.site', 'scholar.google.com'].some((d) => host.includes(d))) {
      const label = host.split('.')[0];
      otherLinks.push({
        label: label.charAt(0).toUpperCase() + label.slice(1),
        url
      });
    } else if (!website && !host.includes('gmail.com') && !host.includes('yahoo.com') && !host.includes('outlook.com') && !host.includes('schemas.')) {
      website = url;
    }
  }

  return { github, linkedin, website, otherLinks: otherLinks.slice(0, 8) };
};

const isContactLine = (line) => {
  if (!line) return false;
  return /@|https?:\/\/|www\.|linkedin\.com|github\.com/i.test(line)
    || /\+?\d[\d\s\-()]{7,}\d/.test(line);
};

const looksLikeLocation = (line) => {
  if (!line || line.length > 60 || /@|https?:\/\/|\d{5,}/.test(line)) return false;
  const knownHint = /\b(india|usa|united states|uk|united kingdom|canada|germany|australia|singapore|remote|bangalore|bengaluru|delhi|new delhi|noida|gurgaon|gurugram|mumbai|pune|hyderabad|chennai|kolkata|san francisco|new york|london|berlin|toronto|austin|seattle)\b/i;
  if (knownHint.test(line)) return true;
  return /^[A-Z][a-zA-Z\s.-]+,\s*[A-Z][a-zA-Z\s.-]+(?:,\s*[A-Z][a-zA-Z\s.-]+)?$/.test(line.trim());
};

const looksLikePersonName = (line) => {
  if (!line || line.length < 3 || line.length > 52) return false;
  if (isContactLine(line) || /\d/.test(line) || /[|•/]/.test(line)) return false;
  if (detectSectionKey(line)) return false;
  const words = line.trim().split(/\s+/);
  if (words.length < 2 || words.length > 4) return false;
  const forbidden = /\b(resume|curriculum|vitae|engineer|developer|designer|analyst|manager|student|intern|summary|profile|specialist|consultant)\b/i;
  if (forbidden.test(line)) return false;
  return words.every((word) => /^[A-Za-z][A-Za-z.'-]*$/.test(word));
};

const parseHeader = (headerLines, fullText, fallbackName = '') => {
  let name = '';
  let headline = '';
  let location = '';

  const emailMatch = fullText.match(EMAIL_REGEX);
  const contactEmail = emailMatch ? emailMatch[0].toLowerCase() : '';

  const phoneCandidates = headerLines.join(' ').match(PHONE_REGEX) || fullText.slice(0, 600).match(PHONE_REGEX);
  let phone = '';
  if (phoneCandidates) {
    const digits = phoneCandidates[0].replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15 && !/^(19|20)\d{2}/.test(digits)) {
      phone = phoneCandidates[0].trim();
    }
  }

  for (const line of headerLines.slice(0, 8)) {
    const segments = line.split(/\s*[|•]\s*/).map((part) => part.trim()).filter(Boolean);
    for (const seg of segments) {
      if (!name && looksLikePersonName(seg)) {
        name = seg === seg.toUpperCase()
          ? seg.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
          : seg;
        continue;
      }
      if (!location && looksLikeLocation(seg)) {
        location = truncate(seg, 100);
        continue;
      }
      if (
        !headline
        && !isContactLine(seg)
        && !/^curriculum\s+vitae$|^resume$/i.test(seg)
        && seg.length >= 3
        && seg.length <= 90
        && !/\.\s+[A-Z]/.test(seg)
      ) {
        headline = truncate(seg, 120);
      }
    }
  }

  if (!name) name = truncate(fallbackName, 80);

  return { name, headline, location, contactEmail, phone };
};

const parseSkills = (skillLines) => {
  if (!skillLines || !skillLines.length) return [];
  const rawItems = [];

  for (const line of skillLines) {
    let cleaned = line.replace(/^[-*]\s*/, '').trim();
    const colonIdx = cleaned.indexOf(':');
    if (colonIdx > 0 && colonIdx < 38) {
      cleaned = cleaned.slice(colonIdx + 1).trim();
    }
    const parts = cleaned
      .split(/[,;|/•]+/)
      .map((part) => part.replace(/^[-*]\s*/, '').replace(/[.:;]+$/, '').trim())
      .filter((part) => part.length >= 1 && part.length <= 45);
    rawItems.push(...parts);
  }

  const seen = new Set();
  const deduped = [];
  for (const item of rawItems) {
    if (item.split(/\s+/).length > 5) continue;
    if (/^\d+$/.test(item)) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(truncate(item, 60));
    if (deduped.length >= 30) break;
  }
  return deduped;
};

const extractPeriod = (line) => {
  const match = line.match(DATE_RANGE_REGEX);
  if (match) return truncate(match[0].replace(/\s+/g, ' '), 80);
  const year = line.match(/\b(19|20)\d{2}\b/);
  return year ? year[0] : '';
};

const splitRoleCompany = (line) => {
  const cleaned = line.replace(DATE_RANGE_REGEX, '').replace(/^[-*]\s*/, '').replace(/[|•,–—-]+$/, '').trim();
  const sepMatch = cleaned.split(/\s+(?:\||at|@|[-–—])\s+/i).map((p) => p.trim()).filter(Boolean);
  if (sepMatch.length >= 2) {
    return { role: truncate(sepMatch[0], 120), company: truncate(sepMatch.slice(1).join(' - '), 120) };
  }
  const commaParts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
  if (commaParts.length >= 2) {
    return { role: truncate(commaParts[0], 120), company: truncate(commaParts.slice(1).join(', '), 120) };
  }
  return { role: truncate(cleaned, 120), company: '' };
};

const parseExperience = (expLines) => {
  if (!expLines || !expLines.length) return [];
  const entries = [];
  let current = null;

  const pushCurrent = () => {
    if (!current || !current.role) return;
    current.description = truncate(current.bullets.join('\n'), 1400);
    delete current.bullets;
    entries.push(current);
  };

  for (const rawLine of expLines) {
    const isBullet = /^[-*]\s+/.test(rawLine);
    const periodMatch = rawLine.match(DATE_RANGE_REGEX);

    if (periodMatch && !isBullet) {
      pushCurrent();
      const { role, company } = splitRoleCompany(rawLine);
      current = {
        role: role || 'Experience',
        company,
        period: truncate(periodMatch[0], 80),
        bullets: []
      };
      continue;
    }

    if (isBullet) {
      if (current) {
        const bullet = rawLine.replace(/^[-*]\s+/, '').trim();
        if (bullet) current.bullets.push(`• ${bullet}`);
      }
      continue;
    }

    if (!current) {
      const { role, company } = splitRoleCompany(rawLine);
      current = { role, company, period: extractPeriod(rawLine), bullets: [] };
      continue;
    }

    if (!current.company && rawLine.length <= 80 && !/[.!?]$/.test(rawLine)) {
      current.company = truncate(rawLine, 120);
      continue;
    }

    if (!current.period && DATE_RANGE_REGEX.test(rawLine)) {
      current.period = truncate(rawLine.match(DATE_RANGE_REGEX)[0], 80);
      continue;
    }

    // Detect a likely new entry without a date on the same line
    if (current.bullets.length > 0 && rawLine.length <= 85 && !/[.!?]$/.test(rawLine) && (/\||at\s/i.test(rawLine) || /\b(engineer|developer|analyst|designer|manager|intern|lead|specialist|consultant|architect|associate)\b/i.test(rawLine))) {
      pushCurrent();
      const { role, company } = splitRoleCompany(rawLine);
      current = { role, company, period: '', bullets: [] };
      continue;
    }

    current.bullets.push(rawLine);
  }

  pushCurrent();
  return entries.filter((entry) => entry.role && entry.role.length >= 2).slice(0, 15);
};

const parseEducation = (eduLines) => {
  if (!eduLines || !eduLines.length) return [];
  const entries = [];
  let current = null;

  const pushCurrent = () => {
    if (!current || !current.degree) return;
    current.details = truncate(current.detailLines.join(' · '), 800);
    delete current.detailLines;
    entries.push(current);
  };

  for (const rawLine of eduLines) {
    const cleaned = rawLine.replace(/^[-*]\s*/, '').trim();
    const hasDegree = DEGREE_REGEX.test(cleaned);
    const hasInst = INSTITUTION_REGEX.test(cleaned);
    const period = extractPeriod(cleaned);

    if (hasDegree) {
      pushCurrent();
      const withoutPeriod = cleaned.replace(DATE_RANGE_REGEX, '').replace(/\b(19|20)\d{2}\b/, '').replace(/[|•,–—-]+$/, '').trim();
      const parts = withoutPeriod.split(/\s*(?:\||[-–—]|,(?=\s*(?:university|college|institute|school|academy|iit|nit|iiit|bits)))\s*/i).map((p) => p.trim()).filter(Boolean);
      current = {
        degree: truncate(parts[0] || withoutPeriod, 150),
        institution: truncate(parts.slice(1).join(' - '), 150),
        period,
        detailLines: []
      };
      continue;
    }

    if (!current) {
      current = {
        degree: truncate(cleaned.replace(DATE_RANGE_REGEX, '').trim() || cleaned, 150),
        institution: hasInst ? truncate(cleaned, 150) : '',
        period,
        detailLines: []
      };
      continue;
    }

    if (!current.institution && hasInst) {
      current.institution = truncate(cleaned.replace(DATE_RANGE_REGEX, '').replace(/[|•,-]+$/, '').trim(), 150);
      if (!current.period && period) current.period = period;
      continue;
    }

    if (!current.period && period && cleaned.length <= 40) {
      current.period = period;
      continue;
    }

    current.detailLines.push(cleaned);
  }

  pushCurrent();
  return entries.slice(0, 10);
};

const extractTechStack = (text, knownSkills = []) => {
  const lower = String(text || '').toLowerCase();
  const found = [];
  const seen = new Set();

  const candidates = [...new Set([...knownSkills, ...TECH_TOKEN_HINTS])];
  for (const token of candidates) {
    const t = token.trim();
    if (!t || t.length < 2) continue;
    const escaped = t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
    if (regex.test(lower) && !seen.has(t.toLowerCase())) {
      seen.add(t.toLowerCase());
      found.push(truncate(t, 40));
    }
    if (found.length >= 10) break;
  }
  return found;
};

const parseProjects = (projectLines, knownSkills = []) => {
  if (!projectLines || !projectLines.length) return [];
  const entries = [];
  let current = null;

  const pushCurrent = () => {
    if (!current || !current.title) return;
    const desc = current.bullets.join('\n').trim();
    const detectedTech = extractTechStack(`${current.title} ${current.explicitTech} ${desc}`, knownSkills);
    current.description = truncate(desc, 1000);
    current.techStack = detectedTech;
    delete current.bullets;
    delete current.explicitTech;
    entries.push(current);
  };

  for (const rawLine of projectLines) {
    const isBullet = /^[-*]\s+/.test(rawLine);
    const cleaned = rawLine.replace(/^[-*]\s+/, '').trim();
    const urlMatches = cleaned.match(URL_REGEX);
    const explicitTechMatch = cleaned.match(/^(?:tech(?:\s*stack)?|technologies|tools|stack|built\s+with)\s*:\s*(.+)$/i);

    if (explicitTechMatch && current) {
      current.explicitTech += ` ${explicitTechMatch[1]}`;
      continue;
    }

    if (urlMatches && current && cleaned.replace(URL_REGEX, '').trim().length < 25) {
      current.url = current.url || safeUrl(urlMatches[0]);
      continue;
    }

    // Handle single-line "Project Title (Platform - domain.com): Description..." format
    const inlineColonMatch = cleaned.match(/^([^:]{2,72}):\s+(.+)$/);
    if (
      inlineColonMatch
      && !isBullet
      && !/^https?$/i.test(inlineColonMatch[1].trim())
      && !/^(?:note|summary|description|overview|role|impact|outcome|highlights|features|results|challenge|solution)$/i.test(inlineColonMatch[1].trim())
    ) {
      const rawTitle = inlineColonMatch[1].trim();
      const rawDesc = inlineColonMatch[2].trim();
      const titleWordCount = rawTitle.split(/\s+/).length;
      if (titleWordCount <= 9 && !/[.!?]$/.test(rawTitle)) {
        pushCurrent();
        const domainInTitle = rawTitle.match(/\b([a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:com|io|app|dev|org|net|co|ai|xyz|in|me|site|tech))\b/i)
          || rawTitle.match(/\b([a-z0-9-]+\.(?:com|io|app|dev|org|net|co|ai|xyz|in|me|site|tech))\b/i);
        const extractedUrl = (urlMatches && safeUrl(urlMatches[0]))
          || (domainInTitle ? safeUrl(domainInTitle[1]) : '');
        const cleanTitle = rawTitle.replace(/\s*[-–—]\s*[a-z0-9.-]+\.(?:com|io|app|dev|org|net|co|ai|xyz|in|me|site|tech)\b/i, '').trim();
        current = {
          title: truncate(cleanTitle || rawTitle, 120),
          url: extractedUrl,
          explicitTech: '',
          bullets: [rawDesc]
        };
        continue;
      }
    }

    const looksLikeTitle = !isBullet && (
      cleaned.length <= 75
      && !/[.!?]$/.test(cleaned)
      && (!current || current.bullets.length > 0)
    );

    if (looksLikeTitle) {
      pushCurrent();
      const withoutUrl = cleaned.replace(URL_REGEX, '').replace(DATE_RANGE_REGEX, '').trim();
      const titleParts = withoutUrl.split(/\s*(?:\||[-–—])\s*/).map((p) => p.trim()).filter(Boolean);
      current = {
        title: truncate(titleParts[0] || withoutUrl, 120),
        url: urlMatches ? safeUrl(urlMatches[0]) : '',
        explicitTech: titleParts.slice(1).join(', '),
        bullets: []
      };
      continue;
    }

    if (!current) {
      current = {
        title: truncate(cleaned.split(/[:|–—-]/)[0] || cleaned, 120),
        url: urlMatches ? safeUrl(urlMatches[0]) : '',
        explicitTech: '',
        bullets: []
      };
      continue;
    }

    if (urlMatches && !current.url) {
      current.url = safeUrl(urlMatches[0]);
    }
    current.bullets.push(isBullet ? `• ${cleaned}` : cleaned);
  }

  pushCurrent();
  return entries.filter((entry) => entry.title && entry.title.length >= 2).slice(0, 12);
};

const parseCertifications = (certLines) => {
  if (!certLines || !certLines.length) return [];
  const entries = [];
  for (const rawLine of certLines) {
    const cleaned = rawLine.replace(/^[-*]\s+/, '').trim();
    if (!cleaned || cleaned.length < 3) continue;
    const yearMatch = cleaned.match(SINGLE_YEAR_REGEX);
    const year = yearMatch ? yearMatch[0] : '';
    const withoutYear = cleaned.replace(/\b(19|20)\d{2}\b/, '').replace(/[(),-]+$/, '').trim();
    const parts = withoutYear.split(/\s*(?:\||[-–—]|by|from)\s*/i).map((p) => p.trim()).filter(Boolean);
    entries.push({
      name: truncate(parts[0] || cleaned, 160),
      issuer: truncate(parts.slice(1).join(' - '), 120),
      year
    });
    if (entries.length >= 12) break;
  }
  return entries;
};

const parseAchievements = (achLines) => {
  if (!achLines || !achLines.length) return [];
  return achLines
    .map((line) => line.replace(/^[-*]\s+/, '').trim())
    .filter((line) => line.length >= 6)
    .map((line) => truncate(line, 280))
    .slice(0, 12);
};

const computeTotalYearsExperience = (experience) => {
  const currentYear = new Date().getFullYear();
  let minYear = Infinity;
  let maxYear = -Infinity;
  let hasFullTime = false;

  for (const item of experience || []) {
    if (!/\bintern\b|\btrainee\b/i.test(item.role || '')) {
      hasFullTime = true;
    }
    const period = item.period || '';
    const years = [...period.matchAll(/\b(19|20)\d{2}\b/g)].map((m) => Number(m[0]));
    if (years.length > 0) {
      minYear = Math.min(minYear, ...years);
      maxYear = Math.max(maxYear, ...years);
    }
    if (/present|current|now|ongoing/i.test(period)) {
      maxYear = Math.max(maxYear, currentYear);
    }
  }

  if (!Number.isFinite(minYear) || !Number.isFinite(maxYear) || maxYear < minYear) {
    return { years: 0, hasFullTime };
  }
  return { years: Math.max(0, maxYear - minYear), hasFullTime };
};

const classifyProfession = ({ headline, summary, skills, experience, education, fullText }) => {
  const headlineAndRoles = `${headline} ${(experience || []).map((e) => e.role).join(' ')}`.toLowerCase();
  const body = `${summary} ${(skills || []).join(' ')} ${fullText.slice(0, 4000)}`.toLowerCase();

  let best = { key: 'general', label: 'Professional', industry: 'Multidisciplinary', themePreset: 'general', score: 0 };

  for (const profile of PROFESSION_PROFILES) {
    let score = 0;
    for (const keyword of profile.keywords) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
      if (regex.test(headlineAndRoles)) {
        score += 4;
      } else if (regex.test(body)) {
        score += 1;
      }
    }
    if (score > best.score) {
      best = {
        key: profile.key,
        label: profile.label,
        industry: profile.industry,
        themePreset: profile.themePreset,
        score
      };
    }
  }

  const { years, hasFullTime } = computeTotalYearsExperience(experience);
  const onlyInternships = experience.length > 0 && !hasFullTime;
  const studentHint = /\b(student|fresher|undergraduate|graduating|expected\s+202[5-9]|seeking\s+(?:an\s+)?internship|entry[- ]level)\b/i.test(`${headline} ${summary}`);

  let experienceLevel = 'Mid-Level';
  if ((experience.length === 0 && education.length > 0) || onlyInternships || (studentHint && years <= 1)) {
    experienceLevel = 'Student / Fresher';
  } else if (/\b(principal|staff|director|vp|head\s+of|chief|architect)\b/i.test(headlineAndRoles) || (years >= 10 && !/\bsenior\b|\bsr\.?\b/i.test(headline))) {
    experienceLevel = 'Lead / Principal';
  } else if (/\bsenior\b|\bsr\.?\b/i.test(headlineAndRoles) || years >= 5) {
    experienceLevel = 'Senior';
  } else if (years <= 2) {
    experienceLevel = 'Entry Level';
  }

  // Only route to student_fresher theme when there is no strong professional specialization OR user is clearly a student/fresher with minimal experience
  let themePreset = best.themePreset;
  let profession = best.key;
  let professionLabel = best.label;
  if (experienceLevel === 'Student / Fresher' && best.score < 8) {
    profession = 'student_fresher';
    professionLabel = 'Student & Emerging Talent';
    themePreset = 'student_fresher';
  }

  const primaryExpertise = skills.length > 0
    ? truncate(skills.slice(0, 4).join(', '), 160)
    : best.label;

  return {
    profession,
    professionLabel,
    industry: best.industry,
    experienceLevel,
    primaryExpertise,
    themePreset
  };
};

const buildProfessionalBio = ({ summaryLines, headline, skills, experience, education }) => {
  if (summaryLines && summaryLines.length > 0) {
    return truncate(summaryLines.join(' ').replace(/^[-*]\s*/, ''), 1800);
  }

  // Strictly factual fallback using ONLY extracted fields — zero fabrication.
  const parts = [];
  if (headline) {
    parts.push(`${headline}${skills.length ? ` working with ${skills.slice(0, 4).join(', ')}.` : '.'}`);
  } else if (skills.length > 0) {
    parts.push(`Focused on ${skills.slice(0, 5).join(', ')}.`);
  }
  if (experience.length > 0 && experience[0].company) {
    parts.push(`Most recent experience: ${experience[0].role} at ${experience[0].company}.`);
  } else if (education.length > 0) {
    const edu = education[0];
    parts.push(`Education: ${edu.degree}${edu.institution ? `, ${edu.institution}` : ''}.`);
  }
  return truncate(parts.join(' '), 1800);
};

const parseResumeText = (rawText, options = {}) => {
  const { embeddedLinks = [], fallbackName = '' } = options;
  const text = cleanText(rawText);
  if (!text || text.length < 30) {
    throw new Error('Could not extract readable text from this resume. Please upload a text-based PDF or DOCX file (not a scanned image).');
  }

  const { sections } = splitIntoSections(text);
  const header = parseHeader(sections.header || [], text, fallbackName);
  const links = extractLinks(`${text}\n${(sections.contact || []).join('\n')}`, embeddedLinks);
  const skills = parseSkills(sections.skills || []);
  const experience = parseExperience(sections.experience || []);
  const education = parseEducation(sections.education || []);
  const projects = parseProjects(sections.projects || [], skills);
  const certifications = parseCertifications(sections.certifications || []);
  const achievements = parseAchievements(sections.achievements || []);

  const headline = header.headline || (experience[0]?.role ? truncate(experience[0].role, 120) : '');
  const bio = buildProfessionalBio({
    summaryLines: sections.summary || [],
    headline,
    skills,
    experience,
    education
  });

  const classification = classifyProfession({
    headline,
    summary: bio,
    skills,
    experience,
    education,
    fullText: text
  });

  return {
    name: header.name || truncate(fallbackName, 80) || 'Portfolio Owner',
    headline: headline || classification.professionLabel,
    bio,
    location: header.location,
    contactEmail: header.contactEmail,
    phone: header.phone,
    website: links.website,
    github: links.github,
    linkedin: links.linkedin,
    otherLinks: links.otherLinks,
    skills,
    projects,
    experience,
    education,
    certifications,
    achievements,
    ...classification
  };
};

module.exports = {
  ALLOWED_EXTENSIONS,
  MAX_FILE_BYTES,
  extractTextFromResume,
  parseResumeText,
  validateResumeFile
};
