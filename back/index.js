require('dotenv').config();
const express = require('express');
<<<<<<< HEAD
const mongoose = require('mongoose');
const cors = require('cors');
=======
const morgan = require('morgan');
const mongoose = require('mongoose');
const studyRouter = require('./routes/study.router');
const e = require('cors');
require("dotenv").config();



const hostname = 'localhost';
const port = 3000;
>>>>>>> 524f2e2d5afab6dc7a877c63211d3325bed0f9d5

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
<<<<<<< HEAD
app.use(express.urlencoded({ extended: true }));
=======
//data base connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("DB connected"))
  .catch(err => console.error(err));

const jwtSecret = process.env.JWT_SECRET;

app.use('/studies', studyRouter);
>>>>>>> 524f2e2d5afab6dc7a877c63211d3325bed0f9d5

// Servir les fichiers statiques (images extraites)
app.use('/uploads', express.static('uploads'));

// Connexion MongoDB
mongoose.connect(process.env.MONGO_URI)
.then(() => {
  console.log('✅ MongoDB connecté avec succès !');
  console.log('📊 Base de données:', mongoose.connection.name);
})
.catch(err => {
  console.error('❌ Erreur de connexion MongoDB:', err.message);
  process.exit(1);
});

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/courses', require('./routes/course.routes'));
app.use('/api/quizzes', require('./routes/quiz.routes'));
// app.use('/api/users', require('./routes/user.routes'));

// Route de test
app.get('/', (req, res) => {
  res.json({ 
    message: 'API QuizMaths - Bienvenue !',
    version: '1.0.0',
    status: 'running'
  });
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route non trouvée' });
});

// Gestion des erreurs globales
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Erreur serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📍 Environnement: ${process.env.NODE_ENV}`);
});