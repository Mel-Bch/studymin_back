const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Le titre est requis'],
    trim: true
  },
  pdfName: {
    type: String,
    required: [true, 'Le nom du fichier PDF est requis']
  },
  pdfPath: {
    type: String,
    required: [true, 'Le chemin du fichier PDF est requis']
  },
  text: {
    type: String,
    required: [true, 'Le texte extrait est requis']
  },
  images: [{
    page: Number,
    path: String,
    filename: String,
    url: String,
    analysis: {
      type: {
        type: String,
        enum: ['graphique', 'formule', 'schéma', 'tableau', 'exemple', 'illustration']
      },
      description: String,
      keywords: [String],
      usefulForQuiz: Boolean
    }
  }],
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quizzesGenerated: {
    type: Number,
    default: 0
  },
  metadata: {
    fileSize: Number,
    pageCount: Number,
    imageCount: {
      type: Number,
      default: 0
    },
    uploadDate: {
      type: Date,
      default: Date.now
    }
  },
  status: {
    type: String,
    enum: ['processing', 'ready', 'error'],
    default: 'ready'
  }
}, {
  timestamps: true
});

// Index pour recherche rapide
courseSchema.index({ title: 'text' });
courseSchema.index({ uploadedBy: 1 });

module.exports = mongoose.model('Course', courseSchema);