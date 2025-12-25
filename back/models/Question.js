const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Le texte de la question est requis'],
    trim: true
  },
  type: {
    type: String,
    enum: ['multiple_choice', 'true_false', 'fill_blank'],
    default: 'multiple_choice'
  },
  image: {
    url: {
      type: String,
      default: null
    },
    path: {
      type: String,
      default: null
    },
    description: {
      type: String,
      default: ''
    },
    position: {
      type: String,
      enum: ['question', 'option', 'explanation'],
      default: 'question'
    }
  },
  options: [{
    text: {
      type: String,
      required: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    image: {
      url: String,
      description: String
    }
  }],
  correctAnswer: {
    type: String,
    required: true
  },
  explanation: {
    type: String,
    default: ''
  },
  explanationImage: {
    url: String,
    path: String,
    description: String
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  points: {
    type: Number,
    default: 1
  },
  category: {
    type: String,
    default: 'général'
  },
  sourceText: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Question', questionSchema);