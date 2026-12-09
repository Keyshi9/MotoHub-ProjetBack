/**
 * @file    auth.service.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Règles métier de l'authentification : inscription (RB-01, RB-02) et connexion (EF-01).
 */
const jwt = require('jsonwebtoken');
const { jwt: configJwt } = require('../config/env');
const AppError = require('../utils/AppError');
const { hacher, verifier, HASH_FACTICE } = require('../utils/password');
const utilisateurRepository = require('../repositories/utilisateur.repository');

/**
 * Crée un compte utilisateur au rôle « employe ».
 * @returns {Promise<object>} L'utilisateur créé (sans hash)
 * @throws {AppError} 409 EMAIL_ALREADY_USED si l'e-mail est déjà pris (RB-01)
 */
async function inscrire({ nom, email, motDePasse, role = 'employe' }) {
  if (await utilisateurRepository.trouverParEmail(email)) {
    throw new AppError(409, 'EMAIL_ALREADY_USED', 'Cet e-mail est déjà utilisé.');
  }

  const motDePasseHash = await hacher(motDePasse); // RB-02 : jamais de clair en base
  try {
    return await utilisateurRepository.creer({ nom, email, motDePasseHash, role });
  } catch (err) {
    // Deux inscriptions simultanées : la contrainte UNIQUE de MySQL tranche.
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'EMAIL_ALREADY_USED', 'Cet e-mail est déjà utilisé.');
    }
    throw err;
  }
}

/**
 * Vérifie les identifiants et émet un JWT signé (HS256).
 * @returns {Promise<{token: string, utilisateur: object}>}
 * @throws {AppError} 401 INVALID_CREDENTIALS (même message si e-mail ou mot de passe faux)
 */
async function connecter({ email, motDePasse }) {
  const utilisateur = await utilisateurRepository.trouverParEmail(email);
  const valide = await verifier(motDePasse, utilisateur ? utilisateur.mot_de_passe_hash : HASH_FACTICE);

  if (!utilisateur || !valide) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou mot de passe incorrect.');
  }

  const token = jwt.sign({ role: utilisateur.role }, configJwt.secret, {
    algorithm: 'HS256',
    subject: String(utilisateur.id),
    expiresIn: configJwt.expiresIn,
  });

  const { mot_de_passe_hash: _hash, ...utilisateurPublic } = utilisateur;
  return { token, utilisateur: utilisateurPublic };
}

module.exports = { inscrire, connecter };
