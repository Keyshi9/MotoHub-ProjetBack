/**
 * @file    auth.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation et nettoyage des corps de requête de /api/auth (EF-09).
 *
 * Chaque fonction retourne les données nettoyées ou lève une AppError 400
 * listant tous les champs en erreur (et pas seulement le premier).
 */
const AppError = require('../utils/AppError');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONGUEUR_MIN_MOT_DE_PASSE = 8;
// bcrypt ne lit que les 72 premiers octets : on borne pour éviter toute ambiguïté.
const LONGUEUR_MAX_MOT_DE_PASSE = 72;

/** @returns {boolean} true si la valeur est une chaîne non vide une fois "trimmée" */
const estTexte = (valeur) => typeof valeur === 'string' && valeur.trim() !== '';

function lever(details) {
  throw new AppError(400, 'VALIDATION_ERROR', 'Données invalides.', details);
}

/**
 * @param {object} corps Corps JSON reçu (peut être undefined si aucun JSON envoyé)
 * @returns {{email: string, motDePasse: string}}
 */
function validerLogin(corps = {}) {
  const details = [];
  if (!estTexte(corps.email)) details.push({ champ: 'email', message: 'E-mail obligatoire.' });
  if (typeof corps.motDePasse !== 'string' || corps.motDePasse === '') {
    details.push({ champ: 'motDePasse', message: 'Mot de passe obligatoire.' });
  }
  if (details.length > 0) lever(details);

  return { email: corps.email.trim().toLowerCase(), motDePasse: corps.motDePasse };
}

/**
 * Le rôle n'est volontairement pas lu ici : un compte créé par /register est
 * toujours « employe » (pas d'élévation de privilèges par le client).
 * @param {object} corps Corps JSON reçu
 * @returns {{nom: string, email: string, motDePasse: string}}
 */
function validerInscription(corps = {}) {
  const details = [];

  if (!estTexte(corps.nom)) {
    details.push({ champ: 'nom', message: 'Nom obligatoire.' });
  } else if (corps.nom.trim().length > 100) {
    details.push({ champ: 'nom', message: '100 caractères maximum.' });
  }

  if (!estTexte(corps.email) || !REGEX_EMAIL.test(corps.email.trim())) {
    details.push({ champ: 'email', message: 'E-mail obligatoire et valide.' });
  } else if (corps.email.trim().length > 255) {
    details.push({ champ: 'email', message: '255 caractères maximum.' });
  }

  if (
    typeof corps.motDePasse !== 'string' ||
    corps.motDePasse.length < LONGUEUR_MIN_MOT_DE_PASSE ||
    corps.motDePasse.length > LONGUEUR_MAX_MOT_DE_PASSE
  ) {
    details.push({
      champ: 'motDePasse',
      message: `Entre ${LONGUEUR_MIN_MOT_DE_PASSE} et ${LONGUEUR_MAX_MOT_DE_PASSE} caractères.`,
    });
  }

  if (details.length > 0) lever(details);

  return {
    nom: corps.nom.trim(),
    email: corps.email.trim().toLowerCase(),
    motDePasse: corps.motDePasse,
  };
}

module.exports = { validerLogin, validerInscription };
