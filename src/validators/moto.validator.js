/**
 * @file    moto.validator.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Validation des entrées de /api/motos (EF-09, RB-11).
 */
const { creerCollecteur, lireTexte, lireEntier } = require('../utils/validation');

const ANNEE_MIN = 1885; // première moto de l'histoire
const anneeMax = () => new Date().getFullYear() + 1; // modèles de l'année suivante

/** Met en majuscules une valeur de texte lue (immatriculation, châssis), sans casser null. */
const majuscules = (valeur) => (valeur === null ? null : valeur.toUpperCase());

/**
 * Forme canonique d'une plaque, pour que « vd123456 », « VD 123456 » et « VD-123456 » comptent
 * pour la même plaque (RB-04) : majuscules, séparateurs retirés, puis « VD 123456 » quand la plaque
 * est de la forme lettres + chiffres.
 */
function normaliserPlaque(valeur) {
  if (valeur === null) return null;
  const plaque = valeur.toUpperCase().replace(/[\s.-]+/g, '');
  const m = /^([A-Z]{1,3})(\d+)$/.exec(plaque);
  return m ? `${m[1]} ${m[2]}` : plaque;
}

/**
 * Corps d'un POST ou d'un PUT. Le kilométrage vaut 0 par défaut ; il ne peut pas être négatif (RB-11).
 * @returns {{marque, modele, annee, immatriculation, numero_chassis, kilometrage, client_id}}
 */
function validerMoto(corps = {}) {
  const c = creerCollecteur();
  const donnees = {
    marque: lireTexte(c, corps, 'marque', { obligatoire: true, max: 100 }),
    modele: lireTexte(c, corps, 'modele', { obligatoire: true, max: 100 }),
    annee: lireEntier(c, corps, 'annee', { min: ANNEE_MIN, max: anneeMax() }),
    immatriculation: normaliserPlaque(lireTexte(c, corps, 'immatriculation', { max: 20 })),
    numero_chassis: majuscules(lireTexte(c, corps, 'numero_chassis', { max: 30 }))?.replace(/\s+/g, '') ?? null,
    kilometrage: lireEntier(c, corps, 'kilometrage', { min: 0 }) ?? 0,
    client_id: lireEntier(c, corps, 'client_id', { obligatoire: true, min: 1 }),
  };
  c.lever();
  return donnees;
}

/** Filtres de GET /api/motos : ?q=&marque=&modele=&immatriculation=&annee=&client_id= */
function validerFiltresMotos(requete = {}) {
  const c = creerCollecteur();
  const filtres = {
    q: lireTexte(c, requete, 'q', { max: 100 }),
    marque: lireTexte(c, requete, 'marque', { max: 100 }),
    modele: lireTexte(c, requete, 'modele', { max: 100 }),
    immatriculation: lireTexte(c, requete, 'immatriculation', { max: 20 }),
    annee: lireEntier(c, requete, 'annee', { min: ANNEE_MIN, max: anneeMax() }),
    client_id: lireEntier(c, requete, 'client_id', { min: 1 }),
  };
  c.lever();
  return filtres;
}

module.exports = { validerMoto, validerFiltresMotos };
