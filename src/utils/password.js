/**
 * @file    password.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Hachage et vérification des mots de passe avec bcrypt (RB-02).
 *
 * Le mot de passe en clair ne quitte jamais ce module : seul le hash
 * (qui contient son propre sel) est stocké en base, colonne mot_de_passe_hash.
 */
const bcrypt = require('bcrypt');
const { bcryptSaltRounds } = require('../config/env');

/**
 * @param {string} motDePasse Mot de passe en clair
 * @returns {Promise<string>} Hash bcrypt (60 caractères)
 */
function hacher(motDePasse) {
  return bcrypt.hash(motDePasse, bcryptSaltRounds);
}

/**
 * @param {string} motDePasse Mot de passe en clair saisi par l'utilisateur
 * @param {string} hash       Hash stocké en base
 * @returns {Promise<boolean>} true si le mot de passe correspond au hash
 */
function verifier(motDePasse, hash) {
  return bcrypt.compare(motDePasse, hash);
}

/**
 * Hash valide mais factice, calculé une fois au chargement. Sert au login quand
 * l'e-mail est inconnu : on fait quand même un vrai bcrypt.compare pour que le
 * temps de réponse ne révèle pas si le compte existe.
 */
const HASH_FACTICE = bcrypt.hashSync('mot-de-passe-factice', bcryptSaltRounds);

module.exports = { hacher, verifier, HASH_FACTICE };
