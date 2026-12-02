/**
 * @file    auth.routes.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Routes /api/auth (login publique, register à restreindre avec la tâche #14).
 */
const { Router } = require('express');
const authController = require('../controllers/auth.controller');

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);

module.exports = router;
