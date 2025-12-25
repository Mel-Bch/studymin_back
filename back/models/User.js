const mongoose = require("mongoose");

const QuizHistorySchema = new mongoose.Schema({
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz" },
  score: { type: Number, default: 0 },
  totalQuestions: { type: Number, default: 0 },
  date: { type: Date, default: Date.now }
});

const BattleHistorySchema = new mongoose.Schema({
  opponentId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  userScore: { type: Number, default: 0 },
  opponentScore: { type: Number, default: 0 },
  result: { type: String, enum: ["win", "lose", "draw"] },
  date: { type: Date, default: Date.now }
});

const UserSchema = new mongoose.Schema({

  // Identité
  firstname: { type: String, required: true },
  lastname: { type: String, required: true },
  username: { type: String, unique: true, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },

  // Profil
  classLevel: { 
    type: String, 
    enum: ["6e", "5e", "4e", "3e"],
    required: true 
  },
  avatar: { type: String, default: "" },
  school: { type: String, default: "" },

  // Performances
  xp: { type: Number, default: 0 },           // points d’expérience pour gamification
  rank: { type: Number, default: 1000 },      // rang général ou par school
  level: { type: Number, default: 1 },

  // Historique
  quizHistory: [QuizHistorySchema],
  battles: [BattleHistorySchema],

  // Stats globales
  stats: {
    totalQuizzes: { type: Number, default: 0 },
    totalWins: { type: Number, default: 0 },
    totalLosses: { type: Number, default: 0 },
    totalDraws: { type: Number, default: 0 }
  },

  // Contenu IA
  uploadedNotes: [{
    fileUrl: { type: String },             // PDF stocké
    textExtracted: { type: String },       // texte extrait
    createdAt: { type: Date, default: Date.now }
  }],

  // Crédit IA
  aiCredits: { type: Number, default: 20 }, // limite les analyses PDF


  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", UserSchema);
