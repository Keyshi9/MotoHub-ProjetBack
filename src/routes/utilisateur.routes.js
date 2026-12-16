/**
 * @file    utilisateur.routes.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Routes /api/utilisateurs (EF-03) : gestion des comptes, réservée aux admins (config/droits.js).
 */
const { Router } = require('express');
const controller = require('../controllers/utilisateur.controller');
const { authorize } = require('../middlewares/authenticate');
const { DROITS } = require('../config/droits');

const router = Router();

router.use(authorize(DROITS.gererComptes)); // tout le groupe : admin uniquement

router.get('/', controller.lister);
router.get('/:id', controller.obtenir);
router.put('/:id', controller.modifier);
router.delete('/:id', controller.supprimer);

module.exports = router;
