/**
 * @file    auth.routes.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Routes /api/auth : login publique, register réservée aux admins (RB-12).
 */
const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middlewares/authenticate');
const { DROITS } = require('../config/droits');

const router = Router();

router.post('/login', authController.login);
router.post('/register', authenticate, authorize(DROITS.gererComptes), authController.register);

module.exports = router;
