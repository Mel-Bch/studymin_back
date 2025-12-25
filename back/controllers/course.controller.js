const Course = require('../models/Course');
const pdfExtractor = require('../ai/services/pdfExtractor.service');
const pdfImageExtractor = require('../ai/services/pdfImageExtractor.service');
const fs = require('fs');
const path = require('path');

class CourseController {
  /**
   * Upload et créer un nouveau cours depuis un PDF
   * @route POST /api/courses
   */
  async uploadCourse(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        message: 'Aucun fichier PDF fourni' 
      });
    }

    const { title, extractImages } = req.body;

    if (!title) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        message: 'Le titre du cours est requis' 
      });
    }

    console.log('📄 Extraction du texte du PDF...');
    const pdfInfo = await pdfExtractor.getFullInfo(req.file.path);

    if (!pdfInfo.success) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        message: 'Erreur lors de l\'extraction du PDF',
        error: pdfInfo.error 
      });
    }

    // Créer d'abord le cours pour avoir un ID
    const course = await Course.create({
      title,
      pdfName: req.file.originalname,
      pdfPath: req.file.path,
      text: pdfInfo.text,
      uploadedBy: req.user._id,
      metadata: {
        fileSize: req.file.size,
        pageCount: pdfInfo.metadata.pages,
        uploadDate: new Date()
      },
      status: extractImages === 'true' || extractImages === true ? 'processing' : 'ready'
    });

    // Extraire les images si demandé
    let images = [];
    if (extractImages === 'true' || extractImages === true) {
      console.log('📷 Extraction et analyse des images...');
      try {
        images = await pdfImageExtractor.extractAndAnalyze(
          req.file.path,
          course._id.toString(),
          course.text
        );

        // Mettre à jour le cours avec les images
        course.images = images;
        course.metadata.imageCount = images.length;
        course.status = 'ready';
        await course.save();

        console.log(`✅ ${images.length} images extraites et analysées`);
      } catch (imageError) {
        console.error('❌ Erreur extraction images:', imageError);
        course.status = 'ready'; // Continuer sans les images
        await course.save();
      }
    }

    console.log('✅ Cours créé avec succès:', course.title, 'par', req.user.name);

    res.status(201).json({
      message: 'Cours uploadé et traité avec succès',
      course: {
        id: course._id,
        title: course.title,
        pdfName: course.pdfName,
        pageCount: pdfInfo.metadata.pages,
        wordCount: pdfInfo.analysis.wordCount,
        imageCount: images.length,
        difficulty: pdfInfo.analysis.difficulty,
        sections: pdfInfo.sections.length,
        hasImages: images.length > 0
      },
      analysis: pdfInfo.analysis,
      images: images.map(img => ({
        page: img.page,
        url: img.url,
        type: img.analysis?.type,
        description: img.analysis?.description,
        usefulForQuiz: img.analysis?.usefulForQuiz
      }))
    });

  } catch (error) {
    console.error('❌ Erreur upload cours:', error);
    
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      message: 'Erreur lors de l\'upload du cours',
      error: error.message 
    });
  }
}

  /**
   * Récupérer MES cours uniquement
   * @route GET /api/courses/my-courses
   */
  async getMyCourses(req, res) {
    try {
      const courses = await Course.find({ uploadedBy: req.user._id })
        .select('-text')
        .sort({ createdAt: -1 });

      res.json({
        message: 'Mes cours',
        count: courses.length,
        courses
      });

    } catch (error) {
      console.error('❌ Erreur récupération mes cours:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la récupération de vos cours',
        error: error.message 
      });
    }
  }

  /**
   * [ADMIN] Récupérer tous les cours de tous les utilisateurs
   * @route GET /api/courses/admin/all
   */
  async getAllCourses(req, res) {
    try {
      const courses = await Course.find()
        .populate('uploadedBy', 'name email')
        .select('-text')
        .sort({ createdAt: -1 });

      res.json({
        message: 'Tous les cours (admin)',
        count: courses.length,
        courses
      });

    } catch (error) {
      console.error('❌ Erreur récupération cours:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la récupération des cours',
        error: error.message 
      });
    }
  }

  /**
   * Récupérer UN de mes cours par ID
   * @route GET /api/courses/:id
   */
  async getCourseById(req, res) {
    try {
      const course = await Course.findOne({
        _id: req.params.id,
        uploadedBy: req.user._id
      });

      if (!course) {
        return res.status(404).json({ 
          message: 'Cours non trouvé ou vous n\'avez pas accès à ce cours' 
        });
      }

      const sections = pdfExtractor.extractSections(course.text);
      const analysis = pdfExtractor.analyzeContent(course.text);

      res.json({
        message: 'Détails du cours',
        course: {
          ...course.toObject(),
          sections,
          analysis
        }
      });

    } catch (error) {
      console.error('❌ Erreur récupération cours:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la récupération du cours',
        error: error.message 
      });
    }
  }

  /**
   * Récupérer le texte complet d'un de mes cours
   * @route GET /api/courses/:id/text
   */
  async getCourseText(req, res) {
    try {
      const course = await Course.findOne({
        _id: req.params.id,
        uploadedBy: req.user._id
      }).select('text title');

      if (!course) {
        return res.status(404).json({ 
          message: 'Cours non trouvé ou vous n\'avez pas accès à ce cours' 
        });
      }

      res.json({
        title: course.title,
        text: course.text
      });

    } catch (error) {
      console.error('❌ Erreur récupération texte:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la récupération du texte',
        error: error.message 
      });
    }
  }

  /**
   * Supprimer un de mes cours
   * @route DELETE /api/courses/:id
   */
  async deleteCourse(req, res) {
    try {
      const course = await Course.findOne({
        _id: req.params.id,
        uploadedBy: req.user._id
      });

      if (!course) {
        return res.status(404).json({ 
          message: 'Cours non trouvé ou vous n\'avez pas la permission' 
        });
      }

      if (fs.existsSync(course.pdfPath)) {
        fs.unlinkSync(course.pdfPath);
        console.log('🗑️ Fichier PDF supprimé:', course.pdfPath);
      }

      await Course.findByIdAndDelete(req.params.id);

      res.json({
        message: 'Cours supprimé avec succès',
        courseId: req.params.id
      });

    } catch (error) {
      console.error('❌ Erreur suppression cours:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la suppression du cours',
        error: error.message 
      });
    }
  }

  /**
   * Mettre à jour un de mes cours
   * @route PATCH /api/courses/:id
   */
  async updateCourse(req, res) {
    try {
      const { title } = req.body;

      const course = await Course.findOne({
        _id: req.params.id,
        uploadedBy: req.user._id
      });

      if (!course) {
        return res.status(404).json({ 
          message: 'Cours non trouvé ou vous n\'avez pas la permission' 
        });
      }

      if (title) {
        course.title = title;
        await course.save();
      }

      res.json({
        message: 'Cours mis à jour avec succès',
        course
      });

    } catch (error) {
      console.error('❌ Erreur mise à jour cours:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la mise à jour du cours',
        error: error.message 
      });
    }
  }

  /**
   * Rechercher dans MES cours
   * @route GET /api/courses/search?q=query
   */
  async searchCourses(req, res) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({ 
          message: 'Paramètre de recherche manquant' 
        });
      }

      const courses = await Course.find({
        uploadedBy: req.user._id,
        title: { $regex: q, $options: 'i' }
      })
      .select('-text')
      .sort({ createdAt: -1 });

      res.json({
        message: 'Résultats de recherche',
        query: q,
        count: courses.length,
        courses
      });

    } catch (error) {
      console.error('❌ Erreur recherche cours:', error);
      res.status(500).json({ 
        message: 'Erreur lors de la recherche',
        error: error.message 
      });
    }
  }

  /**
   * [ADMIN] Supprimer n'importe quel cours
   * @route DELETE /api/courses/admin/:id
   */
  async adminDeleteCourse(req, res) {
    try {
      const course = await Course.findById(req.params.id);

      if (!course) {
        return res.status(404).json({ 
          message: 'Cours non trouvé' 
        });
      }

      if (fs.existsSync(course.pdfPath)) {
        fs.unlinkSync(course.pdfPath);
      }

      await Course.findByIdAndDelete(req.params.id);

      res.json({
        message: 'Cours supprimé avec succès (admin)',
        courseId: req.params.id
      });

    } catch (error) {
      console.error('❌ Erreur suppression cours (admin):', error);
      res.status(500).json({ 
        message: 'Erreur lors de la suppression du cours',
        error: error.message 
      });
    }
  }
}

module.exports = new CourseController();