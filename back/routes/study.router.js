const express = require('express');
const userController = require('../controllers/user.controller');
const authCtrl = require('../controllers/auth.controller');

const router = express.Router();

router.post('/signup', authCtrl.register);
router.post('/auth', authCtrl.login);
router.post('/profile', authCtrl.profile);

module.exports = router;
