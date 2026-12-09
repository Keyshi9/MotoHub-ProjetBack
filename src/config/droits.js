/**
 * @file    droits.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Rôles et droits par opération : un seul endroit à modifier (RB-12, EF-02).
 *
 * Choix retenus (à valider avec l'enseignant, le cahier des charges dit
 * seulement « rôle approprié ») :
 *  - lire et créer : tout utilisateur connecté ;
 *  - modifier      : admin et employé (un employé corrige une fiche ou confirme un rendez-vous) ;
 *  - supprimer     : admin uniquement (opération destructive) ;
 *  - créer un compte (register) : admin uniquement.
 */
const ROLES = Object.freeze({ ADMIN: 'admin', EMPLOYE: 'employe' });

const DROITS = Object.freeze({
  modifier: [ROLES.ADMIN, ROLES.EMPLOYE],
  supprimer: [ROLES.ADMIN],
  gererComptes: [ROLES.ADMIN],
});

module.exports = { ROLES, DROITS };
