/**
 * @file    rendezVous.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation des entrées de /api/rendez-vous (EF-09, RB-08, RB-09).
 */
const {
  creerCollecteur, lireTexte, lireEntier, lireEnum, lireDateHeure, lireDate,
} = require('../utils/validation');

/** Statuts autorisés (RB-09) — correspondent à l'ENUM de la colonne `statut`. */
const STATUTS = ['planifie', 'confirme', 'realise', 'annule'];

/**
 * Corps d'un POST ou d'un PUT. La date doit exister réellement (RB-08) ;
 * le statut vaut « planifie » par défaut (RB-09).
 * @returns {{date_heure, motif, statut, notes, moto_id, client_id}}
 */
function validerRendezVous(corps = {}) {
  const c = creerCollecteur();
  const donnees = {
    date_heure: lireDateHeure(c, corps, 'date_heure', { obligatoire: true }),
    motif: lireTexte(c, corps, 'motif', { obligatoire: true, max: 255 }),
    statut: lireEnum(c, corps, 'statut', STATUTS, { defaut: 'planifie' }),
    notes: lireTexte(c, corps, 'notes', { max: 65535 }),
    moto_id: lireEntier(c, corps, 'moto_id', { obligatoire: true, min: 1 }),
    client_id: lireEntier(c, corps, 'client_id', { obligatoire: true, min: 1 }),
  };
  c.lever();
  return donnees;
}

/** Filtres de GET /api/rendez-vous : ?q=&statut=&client_id=&moto_id=&date=AAAA-MM-JJ&du=&au= (du/au : période) */
function validerFiltresRendezVous(requete = {}) {
  const c = creerCollecteur();
  const filtres = {
    q: lireTexte(c, requete, 'q', { max: 100 }),
    statut: lireEnum(c, requete, 'statut', STATUTS),
    client_id: lireEntier(c, requete, 'client_id', { min: 1 }),
    moto_id: lireEntier(c, requete, 'moto_id', { min: 1 }),
    date: lireDate(c, requete, 'date'),
    du: lireDate(c, requete, 'du'),
    au: lireDate(c, requete, 'au'),
  };
  c.lever();
  return filtres;
}

module.exports = { validerRendezVous, validerFiltresRendezVous };
