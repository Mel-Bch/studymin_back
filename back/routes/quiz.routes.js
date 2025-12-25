const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quiz.controller');
const { protect } = require('../middleware/auth');

// @route   POST /api/quizzes/generate
// @desc    Générer un quiz à partir d'un cours
// @access  Private
router.post('/generate', protect, quizController.generateQuiz);

// @route   GET /api/quizzes/my-quizzes
// @desc    Récupérer mes quiz
// @access  Private
router.get('/my-quizzes', protect, quizController.getMyQuizzes);

// @route   GET /api/quizzes/:id
// @desc    Récupérer un quiz par ID (avec réponses)
// @access  Private
router.get('/:id', protect, quizController.getQuizById);

// @route   GET /api/quizzes/:id/start
// @desc    Démarrer un quiz (sans réponses)
// @access  Private
router.get('/:id/start', protect, quizController.startQuiz);

// @route   POST /api/quizzes/:id/submit
// @desc    Soumettre les réponses d'un quiz
// @access  Private
router.post('/:id/submit', protect, quizController.submitQuiz);

// @route   DELETE /api/quizzes/:id
// @desc    Supprimer un quiz
// @access  Private
router.delete('/:id', protect, quizController.deleteQuiz);

module.exports = router;