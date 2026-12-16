/**
 * @file    utilisateur.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation des entrées de /api/utilisateurs (EF-03, EF-09).
 */
const { creerCollecteur, lireTexte, lireEmail, lireEnum } = require('../utils/validation');
const { lireMotDePasse } = require('./auth.validator');
const { ROLES } = require('../config/droits');

/**
 * Corps d'un PUT : nom et e-mail obligatoires ; `role` et `motDePasse` facultatifs
 * (absents = inchangés).
 * @returns {{nom, email, role: string|null, motDePasse: string|null}}
 */
function validerUtilisateur(corps = {}) {
  const c = creerCollecteur();
  const donnees = {
    nom: lireTexte(c, corps, 'nom', { obligatoire: true, max: 100 }),
    email: lireEmail(c, corps, 'email', { obligatoire: true }),
    role: lireEnum(c, corps, 'role', Object.values(ROLES)),
    motDePasse: lireMotDePasse(c, corps, { obligatoire: false }),
  };
  c.lever();
  return donnees;
}

/** Filtres de GET /api/utilisateurs : ?q=&role= */
function validerFiltresUtilisateurs(requete = {}) {
  const c = creerCollecteur();
  const filtres = {
    q: lireTexte(c, requete, 'q', { max: 100 }),
    role: lireEnum(c, requete, 'role', Object.values(ROLES)),
  };
  c.lever();
  return filtres;
}

module.exports = { validerUtilisateur, validerFiltresUtilisateurs };
