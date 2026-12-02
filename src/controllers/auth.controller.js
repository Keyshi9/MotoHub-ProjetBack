/**
 * @file    auth.controller.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Contrôleur HTTP de /api/auth : lit la requête, appelle le service, écrit la réponse.
 *
 * Express 5 transmet automatiquement au middleware d'erreurs toute exception
 * levée dans un handler async : pas de try/catch nécessaire ici.
 */
const authService = require('../services/auth.service');
const { validerLogin, validerInscription } = require('../validators/auth.validator');

/** POST /api/auth/register → 201 + utilisateur créé */
async function register(req, res) {
  const donnees = validerInscription(req.body);
  const utilisateur = await authService.inscrire(donnees);
  res.status(201).json(utilisateur);
}

/** POST /api/auth/login → 200 + { token, utilisateur } */
async function login(req, res) {
  const identifiants = validerLogin(req.body);
  const resultat = await authService.connecter(identifiants);
  res.status(200).json(resultat);
}

module.exports = { register, login };
