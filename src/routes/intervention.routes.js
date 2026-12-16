/**
 * @file    intervention.routes.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Routes /api/interventions (le JWT est déjà exigé par routes/index.js) : lecture et création pour
 *          tout utilisateur connecté, modification et suppression selon config/droits.js.
 */
const { Router } = require('express');
const controller = require('../controllers/intervention.controller');
const { authorize } = require('../middlewares/authenticate');
const { DROITS } = require('../config/droits');

const router = Router();

router.get('/', controller.lister);
router.get('/:id', controller.obtenir);
router.post('/', controller.creer);
router.put('/:id', authorize(DROITS.modifier), controller.modifier);
router.delete('/:id', authorize(DROITS.supprimer), controller.supprimer);

module.exports = router;
