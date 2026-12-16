/**
 * @file    utilisateur.repository.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Accès aux données de la table `utilisateur` (couche données, #10).
 *
 * Ce fichier ne contient que du SQL : aucune règle métier ici (elles sont
 * dans les services). Toutes les requêtes sont préparées (`?`).
 */
const { pool } = require('../config/database');
const { creerFiltre, contient } = require('../utils/filtreSql');

/** Colonnes publiques : le hash du mot de passe n'en fait volontairement pas partie. */
const COLONNES_PUBLIQUES = 'id, nom, email, role, date_creation';

/**
 * @param {string} email
 * @returns {Promise<object|null>} L'utilisateur AVEC son hash (réservé au login), ou null
 */
async function trouverParEmail(email) {
  const [lignes] = await pool.execute(
    `SELECT ${COLONNES_PUBLIQUES}, mot_de_passe_hash FROM utilisateur WHERE email = ?`,
    [email]
  );
  return lignes[0] || null;
}

/**
 * @param {number} id
 * @returns {Promise<object|null>} L'utilisateur sans son hash, ou null
 */
async function trouverParId(id) {
  const [lignes] = await pool.execute(
    `SELECT ${COLONNES_PUBLIQUES} FROM utilisateur WHERE id = ?`,
    [id]
  );
  return lignes[0] || null;
}

/**
 * Insère un utilisateur. Lève l'erreur MySQL ER_DUP_ENTRY si l'e-mail existe (RB-01).
 * @param {{nom: string, email: string, motDePasseHash: string, role: string}} donnees
 * @returns {Promise<object>} L'utilisateur créé (sans hash)
 */
async function creer({ nom, email, motDePasseHash, role }) {
  const [resultat] = await pool.execute(
    'INSERT INTO utilisateur (nom, email, mot_de_passe_hash, role) VALUES (?, ?, ?, ?)',
    [nom, email, motDePasseHash, role]
  );
  return trouverParId(resultat.insertId);
}

/**
 * @param {{q?: string, role?: string}} filtres Tous optionnels (EF-08)
 * @returns {Promise<object[]>} Utilisateurs sans hash, triés par nom
 */
async function lister({ q, role } = {}) {
  const filtre = creerFiltre();
  if (q) filtre.ajouter('(nom LIKE ? OR email LIKE ?)', contient(q), contient(q));
  if (role) filtre.ajouter('role = ?', role);

  const [lignes] = await pool.execute(
    `SELECT ${COLONNES_PUBLIQUES} FROM utilisateur ${filtre.where} ORDER BY nom, id`,
    filtre.params
  );
  return lignes;
}

/**
 * Modifie un compte. Le hash n'est touché que s'il est fourni.
 * @param {number} id
 * @param {{nom: string, email: string, role: string, motDePasseHash?: string|null}} donnees
 * @returns {Promise<object>} L'utilisateur mis à jour (sans hash)
 */
async function modifier(id, { nom, email, role, motDePasseHash = null }) {
  if (motDePasseHash) {
    await pool.execute(
      'UPDATE utilisateur SET nom = ?, email = ?, role = ?, mot_de_passe_hash = ? WHERE id = ?',
      [nom, email, role, motDePasseHash, id]
    );
  } else {
    await pool.execute('UPDATE utilisateur SET nom = ?, email = ?, role = ? WHERE id = ?', [nom, email, role, id]);
  }
  return trouverParId(id);
}

/** Supprime un compte (les rendez-vous et interventions qu'il a créés restent, leur créateur passe à NULL). */
async function supprimer(id) {
  await pool.execute('DELETE FROM utilisateur WHERE id = ?', [id]);
}

module.exports = { trouverParEmail, trouverParId, lister, creer, modifier, supprimer };
