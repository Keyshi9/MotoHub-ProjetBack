/**
 * @file    client.controller.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Contrôleur HTTP de /api/clients : lit la requête, appelle le service, écrit la réponse.
 *
 * Express 5 transmet automatiquement au middleware d'erreurs toute exception
 * levée dans un handler async : pas de try/catch nécessaire.
 */
const service = require('../services/client.service');
const { validerClient, validerFiltresClients } = require('../validators/client.validator');
const { analyserId } = require('../utils/validation');

/** GET /api/clients → 200 + liste (filtres facultatifs en query string) */
async function lister(req, res) {
  res.status(200).json(await service.lister(validerFiltresClients(req.query)));
}

/** GET /api/clients/:id → 200 + ressource */
async function obtenir(req, res) {
  res.status(200).json(await service.obtenir(analyserId(req.params.id)));
}

/** POST /api/clients → 201 + ressource créée */
async function creer(req, res) {
  res.status(201).json(await service.creer(validerClient(req.body)));
}

/** PUT /api/clients/:id → 200 + ressource mise à jour (remplacement complet) */
async function modifier(req, res) {
  res.status(200).json(await service.modifier(analyserId(req.params.id), validerClient(req.body)));
}

/** DELETE /api/clients/:id → 204 sans corps */
async function supprimer(req, res) {
  await service.supprimer(analyserId(req.params.id));
  res.status(204).end();
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
