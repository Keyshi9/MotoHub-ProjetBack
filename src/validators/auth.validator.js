/**
 * @file    auth.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation des corps de requête de /api/auth (EF-09).
 */
const { creerCollecteur, lireTexte, lireEmail, lireEnum } = require('../utils/validation');
const { ROLES } = require('../config/droits');

const LONGUEUR_MIN_MOT_DE_PASSE = 8;
// bcrypt ne lit que les 72 premiers octets : on borne pour éviter toute ambiguïté.
const LONGUEUR_MAX_MOT_DE_PASSE = 72;

/**
 * @param {object} corps Corps JSON reçu (peut être undefined si aucun JSON envoyé)
 * @returns {{email: string, motDePasse: string}}
 */
function validerLogin(corps = {}) {
  const c = creerCollecteur();
  const email = lireTexte(c, corps, 'email', { obligatoire: true });
  if (typeof corps.motDePasse !== 'string' || corps.motDePasse === '') {
    c.erreur('motDePasse', 'Champ obligatoire.');
  }
  c.lever();
  return { email: email.toLowerCase(), motDePasse: corps.motDePasse };
}

/**
 * @param {object} corps Corps JSON reçu
 * @returns {{nom: string, email: string, motDePasse: string, role: string}}
 *          `role` vaut « employe » par défaut ; seul un admin peut appeler cette route.
 */
function validerInscription(corps = {}) {
  const c = creerCollecteur();
  const nom = lireTexte(c, corps, 'nom', { obligatoire: true, max: 100 });
  const email = lireEmail(c, corps, 'email', { obligatoire: true });
  const role = lireEnum(c, corps, 'role', Object.values(ROLES), { defaut: ROLES.EMPLOYE });

  const mdp = corps.motDePasse;
  if (typeof mdp !== 'string' || mdp.length < LONGUEUR_MIN_MOT_DE_PASSE || mdp.length > LONGUEUR_MAX_MOT_DE_PASSE) {
    c.erreur('motDePasse', `Entre ${LONGUEUR_MIN_MOT_DE_PASSE} et ${LONGUEUR_MAX_MOT_DE_PASSE} caractères.`);
  }

  c.lever();
  return { nom, email, motDePasse: mdp, role };
}

module.exports = { validerLogin, validerInscription };
