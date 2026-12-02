/**
 * @file    index.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Point d'entrée des routes : monte chaque ressource sous /api.
 */
const { Router } = require('express');
const { verifierConnexion } = require('../config/database');
const authRoutes = require('./auth.routes');

const router = Router();

/** GET /api/health → état de l'API et de la connexion MySQL (pratique pour Postman). */
router.get('/health', async (req, res) => {
  await verifierConnexion();
  res.status(200).json({ status: 'ok', database: 'up' });
});

router.use('/auth', authRoutes);

module.exports = router;
