const test = require('node:test');
const assert = require('node:assert/strict');
const { parseResumeText, validateResumeFile } = require('../src/utils/resumeParser');
const { publicPortfolio, sanitizePortfolioUpdate } = require('../src/utils/portfolioBuilder');

test('parses software engineer resume strictly from provided text without fabrication', () => {
  const resume = `
    Aarav Mehta
    Senior Software Engineer
    Bengaluru, India | aarav.mehta@example.com | +91 98765 43210
    https://github.com/aaravmehta | https://linkedin.com/in/aaravmehta

    Professional Summary
    Backend-focused engineer building distributed APIs in Go, Node.js, and PostgreSQL.

    Skills
    Languages: Go, TypeScript, JavaScript, Python
    Cloud: Docker, Kubernetes, AWS, PostgreSQL, Redis

    Experience
    Senior Software Engineer | Acme Systems | Jan 2021 - Present
    - Designed internal event gateway serving payment workflows.
    - Automated CI/CD deployment pipelines with Docker and Kubernetes.

    Software Engineer | Bright Labs | Jun 2018 - Dec 2020
    - Built REST APIs with Node.js and PostgreSQL.

    Projects
    TraceFlow
    - Distributed tracing collector written in Go and React.
    Tech: Go, React, PostgreSQL
    https://github.com/aaravmehta/traceflow

    Education
    B.Tech in Computer Science - IIT Delhi | 2014 - 2018
    CGPA: 8.6

    Certifications
    AWS Certified Solutions Architect - Amazon | 2023

    Achievements
    - Finalist at National Systems Hackathon 2022
  `;

  const parsed = parseResumeText(resume);
  assert.equal(parsed.name, 'Aarav Mehta');
  assert.equal(parsed.headline, 'Senior Software Engineer');
  assert.equal(parsed.location, 'Bengaluru, India');
  assert.equal(parsed.contactEmail, 'aarav.mehta@example.com');
  assert.equal(parsed.github, 'https://github.com/aaravmehta');
  assert.equal(parsed.linkedin, 'https://linkedin.com/in/aaravmehta');
  assert.equal(parsed.profession, 'software_engineer');
  assert.equal(parsed.themePreset, 'software_engineer');
  assert.equal(parsed.experienceLevel, 'Senior');
  assert.ok(parsed.skills.includes('Go'));
  assert.ok(parsed.skills.includes('Kubernetes'));
  assert.equal(parsed.experience.length, 2);
  assert.equal(parsed.projects.length, 1);
  assert.equal(parsed.projects[0].title, 'TraceFlow');
  assert.equal(parsed.education.length, 1);
  assert.equal(parsed.certifications.length, 1);
  assert.equal(parsed.achievements.length, 1);
});

test('classifies data analyst, ui/ux designer, mechanical, marketing, finance, and student resumes distinctly', () => {
  const cases = [
    {
      expected: 'data_analyst',
      text: `Priya Nair\nData Analyst\nMumbai, India\nSkills\nSQL, Tableau, Power BI, Python, Pandas, BigQuery, A/B Testing\nExperience\nData Analyst | InsightCo | 2021 - Present\n- Built executive KPI dashboards in Power BI.`
    },
    {
      expected: 'ui_ux_designer',
      text: `Maya Kapoor\nProduct Designer & UI/UX Designer\nDelhi, India\nSkills\nFigma, Wireframing, Prototyping, User Research, Design Systems, Framer\nExperience\nUI/UX Designer | StudioK | 2022 - Present\n- Crafted component libraries in Figma.`
    },
    {
      expected: 'mechanical_engineer',
      text: `Rohan Verma\nMechanical Design Engineer\nPune, India\nSkills\nSolidWorks, AutoCAD, ANSYS, CAD, FEA, Thermodynamics, GD&T\nExperience\nMechanical Engineer | AeroParts | 2020 - Present\n- Modeled turbine brackets in SolidWorks.`
    },
    {
      expected: 'marketing_professional',
      text: `Neha Sharma\nDigital Marketing Strategist\nGurgaon, India\nSkills\nSEO, SEM, Google Analytics, GA4, HubSpot, Meta Ads, Content Strategy\nExperience\nMarketing Manager | GrowthWave | 2021 - Present\n- Directed multi-channel product launch campaigns.`
    },
    {
      expected: 'finance_professional',
      text: `Kabir Singh\nFinancial Analyst\nLondon, UK\nSkills\nFinancial Modeling, Valuation, DCF, Bloomberg, GAAP, Forecasting, Excel\nExperience\nFinancial Analyst | Meridian Capital | 2019 - Present\n- Prepared quarterly equity research models.`
    },
    {
      expected: 'student_fresher',
      text: `Ananya Rao\nUndergraduate Student\nChennai, India\nEducation\nB.Sc in General Studies - Madras University | 2022 - 2025\nSkills\nCommunication, Teamwork, Research, Presentation`
    }
  ];

  for (const item of cases) {
    const result = parseResumeText(item.text);
    assert.equal(result.profession, item.expected, `Expected ${item.expected} but got ${result.profession}`);
    assert.equal(result.themePreset, item.expected);
  }
});

test('leaves unavailable sections empty instead of fabricating content', () => {
  const minimal = `
    Devon Brooks
    Project Coordinator
    Skills
    Planning, Scheduling, Agile
  `;
  const parsed = parseResumeText(minimal);
  assert.equal(parsed.name, 'Devon Brooks');
  assert.deepEqual(parsed.experience, []);
  assert.deepEqual(parsed.projects, []);
  assert.deepEqual(parsed.education, []);
  assert.deepEqual(parsed.certifications, []);
  assert.deepEqual(parsed.achievements, []);
  assert.equal(parsed.github, '');
  assert.equal(parsed.linkedin, '');
  assert.equal(parsed.contactEmail, '');
});

test('validates file extension and magic bytes safely', () => {
  assert.throws(
    () => validateResumeFile({ originalname: 'virus.exe', size: 100, buffer: Buffer.from('MZ123456') }),
    /PDF and DOCX/
  );
  assert.throws(
    () => validateResumeFile({ originalname: 'fake.pdf', size: 100, buffer: Buffer.from('not a pdf') }),
    /valid PDF/
  );
  assert.equal(
    validateResumeFile({ originalname: 'resume.pdf', size: 100, buffer: Buffer.from('%PDF-1.7 test') }),
    'pdf'
  );
  assert.equal(
    validateResumeFile({ originalname: 'resume.docx', size: 100, buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]) }),
    'docx'
  );
});

test('publicPortfolio hides resume download when disabled and never leaks private login email', () => {
  const hidden = publicPortfolio({
    name: 'Sam',
    username: 'sam-dev',
    email: 'private-login@example.com',
    contactEmail: 'public-contact@example.com',
    password: 'secret',
    allowResumeDownload: false,
    resumeFile: { storedName: 'abc123.pdf', originalName: 'sam.pdf' }
  });
  assert.equal(Object.hasOwn(hidden, 'email'), false);
  assert.equal(Object.hasOwn(hidden, 'password'), false);
  assert.equal(hidden.contactEmail, 'public-contact@example.com');
  assert.equal(hidden.hasResumeDownload, false);
  assert.equal(hidden.resumeFileName, '');

  const visible = publicPortfolio({
    name: 'Sam',
    username: 'sam-dev',
    allowResumeDownload: true,
    resumeFile: { storedName: 'abc123.pdf', originalName: 'sam.pdf' }
  });
  assert.equal(visible.hasResumeDownload, true);
  assert.equal(visible.resumeFileName, 'sam.pdf');
});

test('sanitizePortfolioUpdate accepts themePreset and allowResumeDownload and rejects invalid presets', () => {
  const ok = sanitizePortfolioUpdate({ themePreset: 'data_analyst', allowResumeDownload: false });
  assert.deepEqual(ok, { themePreset: 'data_analyst', allowResumeDownload: false });
  assert.throws(() => sanitizePortfolioUpdate({ themePreset: 'evil_script' }), /invalid/);
});

test('parses inline single-line projects with descriptions and embedded domains', () => {
  const text = `
    Aarav Dev
    Full Stack Developer
    PROJECTS
    RGCI Navigation (iOS/Android): Navigation app for Rajiv Gandhi Cancer Institute with patient wayfinding.
    Accessible Ashoka (iOS/Android): Accessibility-focused navigation app with screen-reader support.
    Veriquon (Web - veriquon.com): Full-stack website deployed on GCP.
    EDUCATION
    B.Tech in Computer Science - UIET | 2020 - 2024
  `;
  const parsed = parseResumeText(text);
  assert.equal(parsed.projects.length, 3);
  assert.equal(parsed.projects[0].title, 'RGCI Navigation (iOS/Android)');
  assert.match(parsed.projects[0].description, /patient wayfinding/);
  assert.equal(parsed.projects[1].title, 'Accessible Ashoka (iOS/Android)');
  assert.equal(parsed.projects[2].url, 'https://veriquon.com/');
});

test('supports Draft vs Published visibility without breaking existing records', () => {
  const draft = publicPortfolio({ name: 'Draft User', username: 'draft-u', isPublished: false });
  assert.equal(draft.isPublished, false);

  const published = publicPortfolio({ name: 'Live User', username: 'live-u', isPublished: true });
  assert.equal(published.isPublished, true);

  // Backward compatibility: legacy records without isPublished stay live
  const legacy = publicPortfolio({ name: 'Legacy User', username: 'legacy-u' });
  assert.equal(legacy.isPublished, true);

  assert.deepEqual(sanitizePortfolioUpdate({ isPublished: true }), { isPublished: true });
  assert.throws(() => sanitizePortfolioUpdate({ isPublished: 'yes' }), /boolean/);
});
