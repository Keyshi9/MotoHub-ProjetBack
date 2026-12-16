/**
 * @file    utilisateur.controller.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Contrôleur HTTP de /api/utilisateurs : lit la requête, appelle le service, écrit la réponse.
 *          La création de compte reste POST /api/auth/register.
 */
const service = require('../services/utilisateur.service');
const { validerUtilisateur, validerFiltresUtilisateurs } = require('../validators/utilisateur.validator');
const { analyserId } = require('../utils/validation');

/** GET /api/utilisateurs → 200 + liste (sans mot de passe) */
async function lister(req, res) {
  res.status(200).json(await service.lister(validerFiltresUtilisateurs(req.query)));
}

/** GET /api/utilisateurs/:id → 200 + compte */
async function obtenir(req, res) {
  res.status(200).json(await service.obtenir(analyserId(req.params.id)));
}

/** PUT /api/utilisateurs/:id → 200 + compte mis à jour */
async function modifier(req, res) {
  const donnees = validerUtilisateur(req.body);
  res.status(200).json(await service.modifier(analyserId(req.params.id), donnees, req.user.id));
}

/** DELETE /api/utilisateurs/:id → 204 sans corps */
async function supprimer(req, res) {
  await service.supprimer(analyserId(req.params.id), req.user.id);
  res.status(204).end();
}

module.exports = { lister, obtenir, modifier, supprimer };
