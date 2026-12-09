/**
 * @file    authenticate.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Middlewares de sécurité : vérification du JWT (401) et du rôle (403) — EF-02, RB-12.
 */
const jwt = require('jsonwebtoken');
const { jwt: configJwt } = require('../config/env');
const AppError = require('../utils/AppError');
const utilisateurRepository = require('../repositories/utilisateur.repository');

/**
 * Exige un en-tête « Authorization: Bearer <jeton> » valide.
 * En cas de succès, `req.user` contient { id, nom, email, role } lus en base :
 * un compte supprimé ou dont le rôle a changé est donc pris en compte tout de suite.
 */
async function authenticate(req, res, next) {
  const [schema, jeton] = (req.headers.authorization || '').split(' ');
  if (schema !== 'Bearer' || !jeton) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Authentification requise : en-tête « Authorization: Bearer <jeton> » manquant.');
  }

  let charge;
  try {
    // Algorithme imposé : refuse les jetons « alg: none » ou signés autrement.
    charge = jwt.verify(jeton, configJwt.secret, { algorithms: ['HS256'] });
  } catch (err) {
    const expire = err.name === 'TokenExpiredError';
    throw new AppError(
      401,
      expire ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
      expire ? 'Jeton expiré, reconnectez-vous.' : 'Jeton invalide.'
    );
  }

  const utilisateur = await utilisateurRepository.trouverParId(Number(charge.sub));
  if (!utilisateur) {
    throw new AppError(401, 'INVALID_TOKEN', 'Jeton invalide : le compte n’existe plus.');
  }

  req.user = utilisateur;
  next();
}

/**
 * Fabrique un middleware qui n'autorise que certains rôles (à placer après `authenticate`).
 * @param {string[]} rolesAutorises Ex. DROITS.supprimer
 */
function authorize(rolesAutorises) {
  return (req, res, next) => {
    if (!rolesAutorises.includes(req.user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'Droits insuffisants pour cette opération.');
    }
    next();
  };
}

module.exports = { authenticate, authorize };
