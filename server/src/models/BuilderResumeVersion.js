const mongoose = require('mongoose');

const builderResumeVersionSchema = new mongoose.Schema(
  {
    portfolioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BuilderPortfolio',
      required: true,
      index: true
    },
    originalName: { type: String, required: true, trim: true, maxlength: 200 },
    mimeType: { type: String, required: true, trim: true, maxlength: 120 },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true, select: false }
  },
  { timestamps: true, collection: 'builderresumeversions' }
);

module.exports = mongoose.model('BuilderResumeVersion', builderResumeVersionSchema);
