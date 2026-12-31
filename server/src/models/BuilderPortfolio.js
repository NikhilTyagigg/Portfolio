const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000 },
    url: { type: String, trim: true, maxlength: 500 },
    techStack: [{ type: String, trim: true, maxlength: 60 }]
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, trim: true, maxlength: 120 },
    period: { type: String, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 1500 }
  },
  { _id: false }
);

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true, maxlength: 160 },
    institution: { type: String, trim: true, maxlength: 160 },
    period: { type: String, trim: true, maxlength: 80 },
    details: { type: String, trim: true, maxlength: 1000 }
  },
  { _id: false }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    issuer: { type: String, trim: true, maxlength: 120, default: '' },
    year: { type: String, trim: true, maxlength: 40, default: '' }
  },
  { _id: false }
);

const linkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    url: { type: String, required: true, trim: true, maxlength: 500 }
  },
  { _id: false }
);

const resumeFileSchema = new mongoose.Schema(
  {
    originalName: { type: String, trim: true, maxlength: 200, default: '' },
    storedName: { type: String, trim: true, maxlength: 200, default: '' },
    storage: { type: String, enum: ['mongodb', 'disk'], default: 'mongodb' },
    mimeType: { type: String, trim: true, maxlength: 120, default: '' },
    size: { type: Number, default: 0 },
    versionId: { type: String, trim: true, maxlength: 64, default: '' },
    uploadedAt: { type: Date }
  },
  { _id: false }
);

const builderPortfolioSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9_-]{3,30}$/
    },
    portfolioSlug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9_-]{3,30}$/
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    headline: { type: String, trim: true, maxlength: 140, default: '' },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    contactEmail: { type: String, trim: true, maxlength: 254, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    profilePicture: { type: String, trim: true, maxlength: 500, default: '' },
    website: { type: String, trim: true, maxlength: 500, default: '' },
    github: { type: String, trim: true, maxlength: 500, default: '' },
    linkedin: { type: String, trim: true, maxlength: 500, default: '' },
    otherLinks: { type: [linkSchema], default: [] },
    skills: { type: [{ type: String, trim: true, maxlength: 60 }], default: [] },
    projects: { type: [projectSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    achievements: { type: [{ type: String, trim: true, maxlength: 300 }], default: [] },
    profession: { type: String, trim: true, maxlength: 60, default: 'general' },
    professionLabel: { type: String, trim: true, maxlength: 80, default: 'Professional' },
    industry: { type: String, trim: true, maxlength: 100, default: '' },
    experienceLevel: { type: String, trim: true, maxlength: 60, default: '' },
    primaryExpertise: { type: String, trim: true, maxlength: 160, default: '' },
    themePreset: { type: String, trim: true, maxlength: 60, default: 'general' },
    templateId: { type: String, trim: true, maxlength: 60, default: 'general' },
    templateVersion: { type: String, trim: true, maxlength: 24, default: '1.0.0' },
    themeConfiguration: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    animationConfiguration: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        splashEnabled: true,
        scrollAnimations: true,
        parallaxIntensity: 1,
        sceneEnabled: true
      })
    },
    draftData: { type: mongoose.Schema.Types.Mixed, default: null },
    publishedData: { type: mongoose.Schema.Types.Mixed, default: null },
    hasUnpublishedChanges: { type: Boolean, default: false },
    publishedVersion: { type: Number, default: 0 },
    allowResumeDownload: { type: Boolean, default: true },
    allowIndexing: { type: Boolean, default: true },
    resumeFile: { type: resumeFileSchema, default: undefined },
    hasGeneratedPortfolio: { type: Boolean, default: false },
    generatedAt: { type: Date },
    publishStatus: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'UNPUBLISHED'],
      default: 'DRAFT'
    },
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'builderportfolios' }
);

module.exports = mongoose.model('BuilderPortfolio', builderPortfolioSchema);
