const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Le titre est requis'],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Le cours source est requis']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'mixed'],
    default: 'mixed'
  },
  timeLimit: {
    type: Number,
    default: 30 // en minutes
  },
  passingScore: {
    type: Number,
    default: 60 // pourcentage
  },
  totalQuestions: {
    type: Number,
    default: 0
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  settings: {
    shuffleQuestions: {
      type: Boolean,
      default: true
    },
    shuffleOptions: {
      type: Boolean,
      default: true
    },
    showExplanations: {
      type: Boolean,
      default: true
    },
    allowRetry: {
      type: Boolean,
      default: true
    }
  },
  stats: {
    timesPlayed: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    highestScore: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Calculer le nombre total de questions et points
quizSchema.pre('save', async function(next) {
  if (this.isModified('questions')) {
    this.totalQuestions = this.questions.length;
    
    // Calculer le total de points
    const Question = mongoose.model('Question');
    const questions = await Question.find({ _id: { $in: this.questions } });
    this.totalPoints = questions.reduce((sum, q) => sum + q.points, 0);
  }
  next();
});

module.exports = mongoose.model('Quiz', quizSchema);