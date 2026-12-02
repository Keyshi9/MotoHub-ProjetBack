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

module.exports = { trouverParEmail, trouverParId, creer };
