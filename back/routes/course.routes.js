const express = require('express');
const router = express.Router();
const courseController = require('../controllers/course.controller');
const { protect, restrictTo } = require('../middleware/auth');
const upload = require('../config/multer.config');

// Routes accessibles à tous les utilisateurs connectés

// @route   GET /api/courses/my-courses
// @desc    Récupérer mes propres cours
// @access  Private
router.get('/my-courses', protect, courseController.getMyCourses);

// @route   GET /api/courses/search
// @desc    Rechercher dans mes cours
// @access  Private
router.get('/search', protect, courseController.searchCourses);

// @route   POST /api/courses
// @desc    Upload un nouveau cours PDF
// @access  Private (tous les utilisateurs)
router.post(
  '/',
  protect,
  upload.single('pdf'),
  courseController.uploadCourse
);

// @route   GET /api/courses/:id
// @desc    Récupérer un de mes cours par ID
// @access  Private
router.get('/:id', protect, courseController.getCourseById);

// @route   GET /api/courses/:id/text
// @desc    Récupérer le texte complet d'un de mes cours
// @access  Private
router.get('/:id/text', protect, courseController.getCourseText);

// @route   PATCH /api/courses/:id
// @desc    Mettre à jour un de mes cours
// @access  Private
router.patch(
  '/:id',
  protect,
  courseController.updateCourse
);

// @route   DELETE /api/courses/:id
// @desc    Supprimer un de mes cours
// @access  Private
router.delete(
  '/:id',
  protect,
  courseController.deleteCourse
);

// Routes admin uniquement (pour modération si besoin)

// @route   GET /api/courses/admin/all
// @desc    Récupérer tous les cours de tous les utilisateurs
// @access  Private/Admin
router.get(
  '/admin/all',
  protect,
  restrictTo('admin'),
  courseController.getAllCourses
);

// @route   DELETE /api/courses/admin/:id
// @desc    Supprimer n'importe quel cours (modération)
// @access  Private/Admin
router.delete(
  '/admin/:id',
  protect,
  restrictTo('admin'),
  courseController.adminDeleteCourse
);

module.exports = router;