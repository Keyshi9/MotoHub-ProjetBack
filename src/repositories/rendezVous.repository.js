/**
 * @file    rendezVous.repository.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Accès aux données de la table `rendez_vous` (SQL uniquement, requêtes préparées).
 */
const { pool } = require('../config/database');
const { creerFiltre } = require('../utils/filtreSql');

const COLONNES = 'id, date_heure, motif, statut, notes, moto_id, client_id, utilisateur_id';

/**
 * @param {{statut?, client_id?, moto_id?, date?}} filtres Tous optionnels (EF-08) ; `date` = jour « AAAA-MM-JJ »
 * @returns {Promise<object[]>} Rendez-vous triés par date
 */
async function lister({ statut, client_id: clientId, moto_id: motoId, date } = {}) {
  const filtre = creerFiltre();
  if (statut) filtre.ajouter('statut = ?', statut);
  if (clientId !== null && clientId !== undefined) filtre.ajouter('client_id = ?', clientId);
  if (motoId !== null && motoId !== undefined) filtre.ajouter('moto_id = ?', motoId);
  if (date) filtre.ajouter('DATE(date_heure) = ?', date);

  const [lignes] = await pool.execute(
    `SELECT ${COLONNES} FROM rendez_vous ${filtre.where} ORDER BY date_heure, id`,
    filtre.params
  );
  return lignes;
}

/** @returns {Promise<object|null>} */
async function trouverParId(id) {
  const [lignes] = await pool.execute(`SELECT ${COLONNES} FROM rendez_vous WHERE id = ?`, [id]);
  return lignes[0] || null;
}

/**
 * Cherche un autre rendez-vous de la même moto au même instant (RB-08).
 * @param {number} motoId
 * @param {string} dateHeure « AAAA-MM-JJ HH:mm:ss »
 * @param {number} [exclureId] Rendez-vous à ignorer (lors d'une modification)
 * @returns {Promise<object|null>}
 */
async function trouverConflit(motoId, dateHeure, exclureId = 0) {
  const [lignes] = await pool.execute(
    `SELECT ${COLONNES} FROM rendez_vous WHERE moto_id = ? AND date_heure = ? AND id <> ?`,
    [motoId, dateHeure, exclureId]
  );
  return lignes[0] || null;
}

/** @returns {Promise<object>} Le rendez-vous créé */
async function creer({ date_heure: dateHeure, motif, statut, notes, moto_id: motoId, client_id: clientId }, utilisateurId) {
  const [resultat] = await pool.execute(
    `INSERT INTO rendez_vous (date_heure, motif, statut, notes, moto_id, client_id, utilisateur_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [dateHeure, motif, statut, notes, motoId, clientId, utilisateurId]
  );
  return trouverParId(resultat.insertId);
}

/** Remplace les champs modifiables (le créateur `utilisateur_id` ne change pas). */
async function modifier(id, { date_heure: dateHeure, motif, statut, notes, moto_id: motoId, client_id: clientId }) {
  await pool.execute(
    `UPDATE rendez_vous SET date_heure = ?, motif = ?, statut = ?, notes = ?, moto_id = ?, client_id = ?
     WHERE id = ?`,
    [dateHeure, motif, statut, notes, motoId, clientId, id]
  );
  return trouverParId(id);
}

async function supprimer(id) {
  await pool.execute('DELETE FROM rendez_vous WHERE id = ?', [id]);
}

module.exports = { lister, trouverParId, trouverConflit, creer, modifier, supprimer };
