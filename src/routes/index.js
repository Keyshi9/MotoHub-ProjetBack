/**
 * @file    index.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Point d'entrée des routes : monte chaque ressource sous /api.
 *
 * Publiques : GET /health et POST /auth/login.
 * Tout le reste exige un JWT valide (RB-12) ; les droits par rôle sont posés route par route.
 */
const { Router } = require('express');
const { verifierConnexion } = require('../config/database');
const { authenticate } = require('../middlewares/authenticate');
const authRoutes = require('./auth.routes');
const clientRoutes = require('./client.routes');
const motoRoutes = require('./moto.routes');
const rendezVousRoutes = require('./rendezVous.routes');
const interventionRoutes = require('./intervention.routes');
const utilisateurRoutes = require('./utilisateur.routes');

const router = Router();

/** GET /api/health → état de l'API et de la connexion MySQL (pratique pour Postman). */
router.get('/health', async (req, res) => {
  await verifierConnexion();
  res.status(200).json({ status: 'ok', database: 'up' });
});

router.use('/auth', authRoutes); // login publique ; register protégée dans auth.routes.js
router.use('/clients', authenticate, clientRoutes);
router.use('/motos', authenticate, motoRoutes);
router.use('/rendez-vous', authenticate, rendezVousRoutes);
router.use('/interventions', authenticate, interventionRoutes);
router.use('/utilisateurs', authenticate, utilisateurRoutes);

module.exports = router;
