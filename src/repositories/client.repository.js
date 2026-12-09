/**
 * @file    client.repository.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Accès aux données de la table `client` (SQL uniquement, requêtes préparées).
 */
const { pool } = require('../config/database');
const { creerFiltre, contient } = require('../utils/filtreSql');

const COLONNES = 'id, nom, prenom, email, telephone, adresse, date_creation';

/**
 * @param {{q?: string, email?: string, telephone?: string}} filtres Tous optionnels (EF-08)
 * @returns {Promise<object[]>} Clients triés par nom puis prénom
 */
async function lister({ q, email, telephone } = {}) {
  const filtre = creerFiltre();
  if (q) filtre.ajouter('(nom LIKE ? OR prenom LIKE ? OR email LIKE ?)', contient(q), contient(q), contient(q));
  if (email) filtre.ajouter('email LIKE ?', contient(email));
  if (telephone) filtre.ajouter('telephone LIKE ?', contient(telephone));

  const [lignes] = await pool.execute(
    `SELECT ${COLONNES} FROM client ${filtre.where} ORDER BY nom, prenom, id`,
    filtre.params
  );
  return lignes;
}

/** @returns {Promise<object|null>} */
async function trouverParId(id) {
  const [lignes] = await pool.execute(`SELECT ${COLONNES} FROM client WHERE id = ?`, [id]);
  return lignes[0] || null;
}

/** @returns {Promise<object>} Le client créé */
async function creer({ nom, prenom, email, telephone, adresse }) {
  const [resultat] = await pool.execute(
    'INSERT INTO client (nom, prenom, email, telephone, adresse) VALUES (?, ?, ?, ?, ?)',
    [nom, prenom, email, telephone, adresse]
  );
  return trouverParId(resultat.insertId);
}

/** Remplace les champs modifiables du client. @returns {Promise<object>} Le client à jour */
async function modifier(id, { nom, prenom, email, telephone, adresse }) {
  await pool.execute(
    'UPDATE client SET nom = ?, prenom = ?, email = ?, telephone = ?, adresse = ? WHERE id = ?',
    [nom, prenom, email, telephone, adresse, id]
  );
  return trouverParId(id);
}

async function supprimer(id) {
  await pool.execute('DELETE FROM client WHERE id = ?', [id]);
}

/** @returns {Promise<number>} Nombre de motos du client (bloque la suppression, RB-13) */
async function compterMotos(id) {
  const [[ligne]] = await pool.execute('SELECT COUNT(*) AS total FROM moto WHERE client_id = ?', [id]);
  return ligne.total;
}

/** @returns {Promise<number>} Nombre de rendez-vous du client (bloque la suppression, RB-13) */
async function compterRendezVous(id) {
  const [[ligne]] = await pool.execute('SELECT COUNT(*) AS total FROM rendez_vous WHERE client_id = ?', [id]);
  return ligne.total;
}

module.exports = { lister, trouverParId, creer, modifier, supprimer, compterMotos, compterRendezVous };
