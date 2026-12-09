/**
 * @file    rendezVous.controller.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Contrôleur HTTP de /api/rendez-vous : lit la requête, appelle le service, écrit la réponse.
 *
 * Express 5 transmet automatiquement au middleware d'erreurs toute exception
 * levée dans un handler async : pas de try/catch nécessaire.
 */
const service = require('../services/rendezVous.service');
const { validerRendezVous, validerFiltresRendezVous } = require('../validators/rendezVous.validator');
const { analyserId } = require('../utils/validation');

/** GET /api/rendez-vous → 200 + liste (filtres facultatifs en query string) */
async function lister(req, res) {
  res.status(200).json(await service.lister(validerFiltresRendezVous(req.query)));
}

/** GET /api/rendez-vous/:id → 200 + ressource */
async function obtenir(req, res) {
  res.status(200).json(await service.obtenir(analyserId(req.params.id)));
}

/** POST /api/rendez-vous → 201 + ressource créée */
async function creer(req, res) {
  res.status(201).json(await service.creer(validerRendezVous(req.body), req.user.id));
}

/** PUT /api/rendez-vous/:id → 200 + ressource mise à jour (remplacement complet) */
async function modifier(req, res) {
  res.status(200).json(await service.modifier(analyserId(req.params.id), validerRendezVous(req.body)));
}

/** DELETE /api/rendez-vous/:id → 204 sans corps */
async function supprimer(req, res) {
  await service.supprimer(analyserId(req.params.id));
  res.status(204).end();
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
