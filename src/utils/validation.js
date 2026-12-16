/**
 * @file    validation.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Briques de validation des entrées, partagées par tous les validators (EF-09).
 *
 * Principe : on crée un collecteur, on lit chaque champ avec une fonction
 * `lire…` (qui nettoie la valeur ou note une erreur), puis `collecteur.lever()`
 * renvoie en une seule fois TOUS les champs invalides (400 VALIDATION_ERROR).
 */
const AppError = require('./AppError');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_DATE_HEURE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;
const REGEX_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** @returns {{erreur: Function, lever: Function}} Collecteur d'erreurs de validation */
function creerCollecteur() {
  const details = [];
  return {
    erreur(champ, message) {
      details.push({ champ, message });
    },
    lever() {
      if (details.length > 0) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Données invalides.', details);
      }
    },
  };
}

const estVide = (valeur) =>
  valeur === undefined || valeur === null || (typeof valeur === 'string' && valeur.trim() === '');

/**
 * Lit une chaîne (nettoyée par trim). Retourne null si absente ou invalide.
 * @param {object} options { obligatoire, max, motif (RegExp), messageMotif }
 */
function lireTexte(c, source, champ, { obligatoire = false, max = 255, motif, messageMotif } = {}) {
  const valeur = source[champ];
  if (estVide(valeur)) {
    if (obligatoire) c.erreur(champ, 'Champ obligatoire.');
    return null;
  }
  if (typeof valeur !== 'string') {
    c.erreur(champ, 'Doit être une chaîne de caractères.');
    return null;
  }
  const texte = valeur.trim();
  if (texte.length > max) {
    c.erreur(champ, `${max} caractères maximum.`);
    return null;
  }
  if (motif && !motif.test(texte)) {
    c.erreur(champ, messageMotif || 'Format invalide.');
    return null;
  }
  return texte;
}

/** Lit un e-mail (minuscules). Retourne null si absent ou invalide. */
function lireEmail(c, source, champ, { obligatoire = false } = {}) {
  const email = lireTexte(c, source, champ, {
    obligatoire,
    max: 255,
    motif: REGEX_EMAIL,
    messageMotif: 'E-mail invalide.',
  });
  return email ? email.toLowerCase() : null;
}

/**
 * Lit un entier (nombre JSON ou chaîne de chiffres, donc utilisable pour un
 * corps comme pour des paramètres d'URL). Retourne null si absent ou invalide.
 */
function lireEntier(c, source, champ, { obligatoire = false, min = 0, max = 2147483647 } = {}) {
  const valeur = source[champ];
  if (estVide(valeur)) {
    if (obligatoire) c.erreur(champ, 'Champ obligatoire.');
    return null;
  }
  const nombre = typeof valeur === 'string' && /^-?\d+$/.test(valeur.trim()) ? Number(valeur) : valeur;
  if (!Number.isInteger(nombre)) {
    c.erreur(champ, 'Doit être un nombre entier.');
    return null;
  }
  if (nombre < min) {
    c.erreur(champ, min === 0 ? 'Ne peut pas être négatif.' : `Doit être supérieur ou égal à ${min}.`);
    return null;
  }
  if (nombre > max) {
    c.erreur(champ, `Doit être inférieur ou égal à ${max}.`);
    return null;
  }
  return nombre;
}

/**
 * Lit un montant (nombre ou chaîne, 2 décimales maximum, jamais négatif : RB-11).
 * Retourne un nombre, ou null si absent ou invalide.
 */
function lireMontant(c, source, champ, { obligatoire = false, max = 99999999.99 } = {}) {
  const valeur = source[champ];
  if (estVide(valeur)) {
    if (obligatoire) c.erreur(champ, 'Champ obligatoire.');
    return null;
  }
  const texte = typeof valeur === 'string' ? valeur.trim() : valeur;
  const valide = (typeof texte === 'number' && Number.isFinite(texte)) || (typeof texte === 'string' && /^-?\d+(\.\d+)?$/.test(texte));
  if (!valide) {
    c.erreur(champ, 'Doit être un montant (nombre).');
    return null;
  }
  const montant = Number(texte);
  if (montant < 0) {
    c.erreur(champ, 'Ne peut pas être négatif.');
    return null;
  }
  if (montant > max || Math.round(montant * 100) / 100 !== montant) {
    c.erreur(champ, `Montant invalide (2 décimales maximum, ${max} au plus).`);
    return null;
  }
  return montant;
}

/** Lit une valeur parmi une liste autorisée (RB-09, RB-10). */
function lireEnum(c, source, champ, valeursAutorisees, { defaut = null } = {}) {
  const valeur = source[champ];
  if (estVide(valeur)) return defaut;
  if (!valeursAutorisees.includes(valeur)) {
    c.erreur(champ, `Valeur autorisée : ${valeursAutorisees.join(', ')}.`);
    return null;
  }
  return valeur;
}

/** @returns {boolean} true si année/mois/jour/heure/minute/seconde forment une vraie date */
function estDateReelle(annee, mois, jour, heure = 0, minute = 0, seconde = 0) {
  const d = new Date(Date.UTC(annee, mois - 1, jour, heure, minute, seconde));
  return (
    d.getUTCFullYear() === annee &&
    d.getUTCMonth() === mois - 1 &&
    d.getUTCDate() === jour &&
    d.getUTCHours() === heure &&
    d.getUTCMinutes() === minute &&
    d.getUTCSeconds() === seconde
  );
}

/**
 * Lit une date et heure au format « AAAA-MM-JJ HH:mm[:ss] » (le « T » ISO est accepté,
 * sans fuseau) et la normalise en « AAAA-MM-JJ HH:mm:ss » pour MySQL (RB-08).
 */
function lireDateHeure(c, source, champ, { obligatoire = false } = {}) {
  const texte = lireTexte(c, source, champ, { obligatoire });
  if (texte === null) return null;
  const m = REGEX_DATE_HEURE.exec(texte);
  const [annee, mois, jour, heure, minute, seconde] = m ? m.slice(1).map((x) => Number(x || 0)) : [];
  if (!m || !estDateReelle(annee, mois, jour, heure, minute, seconde)) {
    c.erreur(champ, 'Date invalide. Format attendu : AAAA-MM-JJ HH:mm[:ss].');
    return null;
  }
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] || '00'}`;
}

/** Lit une date seule « AAAA-MM-JJ » (filtres). */
function lireDate(c, source, champ) {
  const texte = lireTexte(c, source, champ);
  if (texte === null) return null;
  const m = REGEX_DATE.exec(texte);
  if (!m || !estDateReelle(Number(m[1]), Number(m[2]), Number(m[3]))) {
    c.erreur(champ, 'Date invalide. Format attendu : AAAA-MM-JJ.');
    return null;
  }
  return texte;
}

/**
 * Convertit un paramètre d'URL (:id) en entier strictement positif.
 * @throws {AppError} 400 INVALID_ID sinon
 */
function analyserId(valeur) {
  if (!/^[1-9]\d*$/.test(String(valeur)) || Number(valeur) > 2147483647) {
    throw new AppError(400, 'INVALID_ID', "L'identifiant doit être un entier positif.");
  }
  return Number(valeur);
}

module.exports = {
  creerCollecteur,
  lireTexte,
  lireEmail,
  lireEntier,
  lireMontant,
  lireEnum,
  lireDateHeure,
  lireDate,
  analyserId,
};
