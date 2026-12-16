/**
 * @file    intervention.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation des entrées de /api/interventions (EF-09, RB-10, RB-11).
 */
const {
  creerCollecteur, lireTexte, lireEntier, lireEnum, lireMontant, lireDateHeure, lireDate,
} = require('../utils/validation');

/** Statuts autorisés (RB-10) — correspondent à l'ENUM de la colonne `statut`. */
const STATUTS = ['ouverte', 'en_cours', 'terminee', 'annulee'];

/**
 * Corps d'un POST ou d'un PUT. Les montants ne peuvent pas être négatifs (RB-11),
 * la date de fin ne peut pas précéder la date de début, le statut vaut « ouverte » par défaut (RB-10).
 * @returns {{description, date_debut, date_fin, statut, cout_estime, cout_final, notes, moto_id, rendez_vous_id}}
 */
function validerIntervention(corps = {}) {
  const c = creerCollecteur();
  const donnees = {
    description: lireTexte(c, corps, 'description', { obligatoire: true, max: 65535 }),
    date_debut: lireDateHeure(c, corps, 'date_debut'),
    date_fin: lireDateHeure(c, corps, 'date_fin'),
    statut: lireEnum(c, corps, 'statut', STATUTS, { defaut: 'ouverte' }),
    cout_estime: lireMontant(c, corps, 'cout_estime'),
    cout_final: lireMontant(c, corps, 'cout_final'),
    notes: lireTexte(c, corps, 'notes', { max: 65535 }),
    moto_id: lireEntier(c, corps, 'moto_id', { obligatoire: true, min: 1 }),
    rendez_vous_id: lireEntier(c, corps, 'rendez_vous_id', { min: 1 }),
  };
  // Les dates sont au format « AAAA-MM-JJ HH:mm:ss » : la comparaison de texte suffit.
  if (donnees.date_debut && donnees.date_fin && donnees.date_fin < donnees.date_debut) {
    c.erreur('date_fin', 'La date de fin ne peut pas précéder la date de début.');
  }
  c.lever();
  return donnees;
}

/** Filtres de GET /api/interventions : ?q=&statut=&moto_id=&client_id=&rendez_vous_id=&du=&au= */
function validerFiltresInterventions(requete = {}) {
  const c = creerCollecteur();
  const filtres = {
    q: lireTexte(c, requete, 'q', { max: 100 }),
    statut: lireEnum(c, requete, 'statut', STATUTS),
    moto_id: lireEntier(c, requete, 'moto_id', { min: 1 }),
    client_id: lireEntier(c, requete, 'client_id', { min: 1 }),
    rendez_vous_id: lireEntier(c, requete, 'rendez_vous_id', { min: 1 }),
    du: lireDate(c, requete, 'du'),
    au: lireDate(c, requete, 'au'),
  };
  c.lever();
  return filtres;
}

module.exports = { validerIntervention, validerFiltresInterventions };
