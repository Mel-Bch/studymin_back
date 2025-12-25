const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Course = require('../models/Course');
const quizGenerator = require('../ai/services/quizGenerator.service');
const claudeQuizGenerator = require('../ai/services/claudeQuizGenerator.service');

class QuizController {
  /**
   * Générer un quiz à partir d'un cours
   * @route POST /api/quizzes/generate
   */
  async generateQuiz(req, res) {
    try {
      const { courseId, title, questionCount, difficulty, useClaude } = req.body;

      // Validation
      if (!courseId) {
        return res.status(400).json({ 
          message: 'L\'ID du cours est requis' 
        });
      }

      // Récupérer le cours (vérifier que c'est bien le cours de l'utilisateur)
      const course = await Course.findOne({
        _id: courseId,
        uploadedBy: req.user._id
      });

      if (!course) {
        return res.status(404).json({ 
          message: 'Cours non trouvé ou vous n\'avez pas accès à ce cours' 
        });
      }

      console.log('🎲 Génération du quiz pour:', course.title);

      let questionsData;

      // Utiliser Claude ou le générateur basique
      if (useClaude !== false) { // Par défaut, utiliser Claude
        console.log('🤖 Utilisation de Claude pour la génération...');
        questionsData = await claudeQuizGenerator.generateQuizFromText(
          course.text, 
          course.images || [], 
          {
            questionCount: questionCount || 10,
            difficulty: difficulty || 'mixed'
          }
        );
      } else {
        console.log('📝 Utilisation du générateur basique...');
        questionsData = await quizGenerator.generateQuiz(course.text, {
          questionCount: questionCount || 10,
          difficulty: difficulty || 'mixed'
        });
      }

      if (questionsData.length === 0) {
        return res.status(400).json({
          message: 'Impossible de générer des questions à partir de ce cours',
          suggestion: 'Le contenu du PDF ne contient peut-être pas assez d\'informations structurées'
        });
      }

      // Sauvegarder les questions
      const savedQuestions = useClaude !== false 
        ? await claudeQuizGenerator.saveQuestions(questionsData)
        : await quizGenerator.saveQuestions(questionsData);

      // Créer le quiz
      const quiz = await Quiz.create({
        title: title || `Quiz - ${course.title}`,
        description: `Quiz généré automatiquement depuis le cours "${course.title}"`,
        courseId: course._id,
        createdBy: req.user._id,
        questions: savedQuestions.map(q => q._id),
        difficulty: difficulty || 'mixed'
      });

      // Populer les questions pour la réponse
      await quiz.populate('questions');

      console.log('✅ Quiz créé avec succès:', quiz.title);

      res.status(201).json({
        message: 'Quiz généré avec succès',
        quiz: {
          id: quiz._id,
          title: quiz.title,
          description: quiz.description,
          totalQuestions: quiz.totalQuestions,
          totalPoints: quiz.totalPoints,
          difficulty: quiz.difficulty,
          timeLimit: quiz.timeLimit,
          questions: quiz.questions
        },
        generatedWith: useClaude !== false ? 'Claude AI' : 'Générateur basique'
      });

    } catch (error) {
      console.error('❌ Erreur génération quiz:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la génération du quiz',
        error: error.message 
      });
    }
  }

  /**
   * Récupérer mes quiz
   * @route GET /api/quizzes/my-quizzes
   */
  async getMyQuizzes(req, res) {
    try {
      const quizzes = await Quiz.find({ createdBy: req.user._id })
        .populate('courseId', 'title pdfName')
        .select('-questions')
        .sort({ createdAt: -1 });

      res.json({
        message: 'Mes quiz',
        count: quizzes.length,
        quizzes
      });

    } catch (error) {
      console.error('❌ Erreur récupération quiz:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la récupération des quiz',
        error: error.message 
      });
    }
  }

  /**
   * Récupérer un quiz par ID
   * @route GET /api/quizzes/:id
   */
  async getQuizById(req, res) {
    try {
      const quiz = await Quiz.findOne({
        _id: req.params.id,
        createdBy: req.user._id
      })
      .populate('questions')
      .populate('courseId', 'title');

      if (!quiz) {
        return res.status(404).json({ 
          message: 'Quiz non trouvé ou vous n\'avez pas accès à ce quiz' 
        });
      }

      // Mélanger les questions si l'option est activée
      if (quiz.settings.shuffleQuestions) {
        quiz.questions = this.shuffleArray(quiz.questions);
      }

      // Mélanger les options de chaque question si activé
      if (quiz.settings.shuffleOptions) {
        quiz.questions = quiz.questions.map(q => {
          if (q.options && q.options.length > 0) {
            q.options = this.shuffleArray(q.options);
          }
          return q;
        });
      }

      res.json({
        message: 'Détails du quiz',
        quiz
      });

    } catch (error) {
      console.error('❌ Erreur récupération quiz:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la récupération du quiz',
        error: error.message 
      });
    }
  }

  /**
   * Démarrer un quiz (obtenir les questions sans les réponses)
   * @route GET /api/quizzes/:id/start
   */
  async startQuiz(req, res) {
    try {
      const quiz = await Quiz.findOne({
        _id: req.params.id,
        createdBy: req.user._id
      })
      .populate('questions')
      .populate('courseId', 'title');

      if (!quiz) {
        return res.status(404).json({ 
          message: 'Quiz non trouvé' 
        });
      }

      // Préparer les questions sans révéler les bonnes réponses
      const questionsForUser = quiz.questions.map(q => ({
        _id: q._id,
        text: q.text,
        type: q.type,
        options: q.options.map(opt => ({
          text: opt.text
          // Ne pas inclure isCorrect
        })),
        points: q.points,
        category: q.category
      }));

      // Mélanger si nécessaire
      let finalQuestions = questionsForUser;
      if (quiz.settings.shuffleQuestions) {
        finalQuestions = this.shuffleArray(questionsForUser);
      }

      if (quiz.settings.shuffleOptions) {
        finalQuestions = finalQuestions.map(q => {
          if (q.options) {
            q.options = this.shuffleArray(q.options);
          }
          return q;
        });
      }

      // Incrémenter le compteur de fois joué
      quiz.stats.timesPlayed += 1;
      await quiz.save();

      res.json({
        message: 'Quiz démarré',
        quiz: {
          id: quiz._id,
          title: quiz.title,
          description: quiz.description,
          courseTitle: quiz.courseId.title,
          totalQuestions: quiz.totalQuestions,
          totalPoints: quiz.totalPoints,
          timeLimit: quiz.timeLimit,
          difficulty: quiz.difficulty
        },
        questions: finalQuestions,
        startTime: new Date()
      });

    } catch (error) {
      console.error('❌ Erreur démarrage quiz:', error);
      res.status(500).json({ 
        message: 'Erreur lors du démarrage du quiz',
        error: error.message 
      });
    }
  }

  /**
   * Soumettre les réponses et obtenir le score
   * @route POST /api/quizzes/:id/submit
   */
  async submitQuiz(req, res) {
    try {
      const { answers } = req.body; // { questionId: selectedAnswer, ... }

      if (!answers || typeof answers !== 'object') {
        return res.status(400).json({ 
          message: 'Les réponses sont requises' 
        });
      }

      const quiz = await Quiz.findOne({
        _id: req.params.id,
        createdBy: req.user._id
      }).populate('questions');

      if (!quiz) {
        return res.status(404).json({ 
          message: 'Quiz non trouvé' 
        });
      }

      // Corriger les réponses
      let score = 0;
      let correctAnswers = 0;
      const results = [];

      quiz.questions.forEach(question => {
        const userAnswer = answers[question._id.toString()];
        const isCorrect = userAnswer === question.correctAnswer ||
                         question.options.find(opt => 
                           opt.text === userAnswer && opt.isCorrect
                         );

        if (isCorrect) {
          score += question.points;
          correctAnswers++;
        }

        results.push({
          questionId: question._id,
          questionText: question.text,
          userAnswer: userAnswer || 'Pas de réponse',
          correctAnswer: question.correctAnswer,
          isCorrect: !!isCorrect,
          points: isCorrect ? question.points : 0,
          explanation: quiz.settings.showExplanations ? question.explanation : undefined
        });
      });

      const percentage = Math.round((score / quiz.totalPoints) * 100);
      const passed = percentage >= quiz.passingScore;

      // Mettre à jour les statistiques du quiz
      const newAverage = (quiz.stats.averageScore * (quiz.stats.timesPlayed - 1) + percentage) / quiz.stats.timesPlayed;
      quiz.stats.averageScore = Math.round(newAverage);
      
      if (percentage > quiz.stats.highestScore) {
        quiz.stats.highestScore = percentage;
      }
      
      await quiz.save();

      res.json({
        message: passed ? 'Félicitations ! Quiz réussi !' : 'Quiz terminé',
        score: {
          points: score,
          totalPoints: quiz.totalPoints,
          percentage: percentage,
          correctAnswers: correctAnswers,
          totalQuestions: quiz.totalQuestions,
          passed: passed,
          passingScore: quiz.passingScore
        },
        results: results,
        canRetry: quiz.settings.allowRetry
      });

    } catch (error) {
      console.error('❌ Erreur soumission quiz:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la soumission du quiz',
        error: error.message 
      });
    }
  }

  /**
   * Supprimer un quiz
   * @route DELETE /api/quizzes/:id
   */
  async deleteQuiz(req, res) {
    try {
      const quiz = await Quiz.findOne({
        _id: req.params.id,
        createdBy: req.user._id
      });

      if (!quiz) {
        return res.status(404).json({ 
          message: 'Quiz non trouvé' 
        });
      }

      // Supprimer les questions associées
      await Question.deleteMany({ _id: { $in: quiz.questions } });

      // Supprimer le quiz
      await Quiz.findByIdAndDelete(req.params.id);

      res.json({
        message: 'Quiz supprimé avec succès',
        quizId: req.params.id
      });

    } catch (error) {
      console.error('❌ Erreur suppression quiz:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la suppression du quiz',
        error: error.message 
      });
    }
  }

  /**
   * Utilitaire pour mélanger un tableau
   */
  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

module.exports = new QuizController();