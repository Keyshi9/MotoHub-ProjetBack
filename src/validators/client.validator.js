/**
 * @file    client.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation des entrées de /api/clients (EF-09).
 */
const { creerCollecteur, lireTexte, lireEmail } = require('../utils/validation');

const MOTIF_TELEPHONE = /^[0-9 +().-]{6,30}$/;

/**
 * Corps d'un POST ou d'un PUT (le PUT remplace la fiche : mêmes règles).
 * @returns {{nom, prenom, email, telephone, adresse}} Valeurs nettoyées (null si absentes)
 */
function validerClient(corps = {}) {
  const c = creerCollecteur();
  const donnees = {
    nom: lireTexte(c, corps, 'nom', { obligatoire: true, max: 100 }),
    prenom: lireTexte(c, corps, 'prenom', { obligatoire: true, max: 100 }),
    email: lireEmail(c, corps, 'email'),
    telephone: lireTexte(c, corps, 'telephone', {
      max: 30,
      motif: MOTIF_TELEPHONE,
      messageMotif: 'Téléphone invalide (chiffres, espaces, + ( ) . - ; 6 à 30 caractères).',
    }),
    adresse: lireTexte(c, corps, 'adresse', { max: 255 }),
  };
  c.lever();
  return donnees;
}

/** Filtres de GET /api/clients : ?q=&email=&telephone= */
function validerFiltresClients(requete = {}) {
  const c = creerCollecteur();
  const filtres = {
    q: lireTexte(c, requete, 'q', { max: 100 }),
    email: lireTexte(c, requete, 'email', { max: 255 }),
    telephone: lireTexte(c, requete, 'telephone', { max: 30 }),
  };
  c.lever();
  return filtres;
}

module.exports = { validerClient, validerFiltresClients };
