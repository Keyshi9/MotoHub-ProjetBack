/**
 * @file    intervention.controller.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Contrôleur HTTP de /api/interventions : lit la requête, appelle le service, écrit la réponse.
 *
 * Express 5 transmet automatiquement au middleware d'erreurs toute exception
 * levée dans un handler async : pas de try/catch nécessaire.
 */
const service = require('../services/intervention.service');
const { validerIntervention, validerFiltresInterventions } = require('../validators/intervention.validator');
const { analyserId } = require('../utils/validation');

/** GET /api/interventions → 200 + liste (filtres facultatifs en query string) */
async function lister(req, res) {
  res.status(200).json(await service.lister(validerFiltresInterventions(req.query)));
}

/** GET /api/interventions/:id → 200 + ressource */
async function obtenir(req, res) {
  res.status(200).json(await service.obtenir(analyserId(req.params.id)));
}

/** POST /api/interventions → 201 + ressource créée */
async function creer(req, res) {
  res.status(201).json(await service.creer(validerIntervention(req.body), req.user.id));
}

/** PUT /api/interventions/:id → 200 + ressource mise à jour (remplacement complet) */
async function modifier(req, res) {
  res.status(200).json(await service.modifier(analyserId(req.params.id), validerIntervention(req.body)));
}

/** DELETE /api/interventions/:id → 204 sans corps */
async function supprimer(req, res) {
  await service.supprimer(analyserId(req.params.id));
  res.status(204).end();
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
