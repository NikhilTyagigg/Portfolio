const mongoose = require('mongoose');

const builderResumeFileSchema = new mongoose.Schema(
  {
    portfolioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BuilderPortfolio',
      required: true,
      unique: true,
      index: true
    },
    originalName: { type: String, required: true, trim: true, maxlength: 200 },
    mimeType: { type: String, required: true, trim: true, maxlength: 120 },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true, select: false }
  },
  { timestamps: true, collection: 'builderresumefiles' }
);

module.exports = mongoose.model('BuilderResumeFile', builderResumeFileSchema);
