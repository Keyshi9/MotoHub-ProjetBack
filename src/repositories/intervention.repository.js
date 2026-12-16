/**
 * @file    intervention.repository.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Accès aux données de la table `intervention` (SQL uniquement, requêtes préparées).
 */
const { pool } = require('../config/database');
const { creerFiltre, contient } = require('../utils/filtreSql');

const COLONNES = `id, description, date_debut, date_fin, statut, cout_estime, cout_final, notes,
  moto_id, rendez_vous_id, utilisateur_id`;

/**
 * @param {{q?, statut?, moto_id?, client_id?, rendez_vous_id?, du?, au?}} filtres Tous optionnels (EF-08).
 *        `du` et `au` bornent la date de début (jours « AAAA-MM-JJ », bornes incluses).
 * @returns {Promise<object[]>} Interventions, les plus récentes d'abord
 */
async function lister({ q, statut, moto_id: motoId, client_id: clientId, rendez_vous_id: rdvId, du, au } = {}) {
  const filtre = creerFiltre();
  if (q) filtre.ajouter('(description LIKE ? OR notes LIKE ?)', contient(q), contient(q));
  if (statut) filtre.ajouter('statut = ?', statut);
  if (motoId !== null && motoId !== undefined) filtre.ajouter('moto_id = ?', motoId);
  if (clientId !== null && clientId !== undefined) {
    filtre.ajouter('moto_id IN (SELECT id FROM moto WHERE client_id = ?)', clientId);
  }
  if (rdvId !== null && rdvId !== undefined) filtre.ajouter('rendez_vous_id = ?', rdvId);
  if (du) filtre.ajouter('DATE(date_debut) >= ?', du);
  if (au) filtre.ajouter('DATE(date_debut) <= ?', au);

  const [lignes] = await pool.execute(
    `SELECT ${COLONNES} FROM intervention ${filtre.where} ORDER BY date_debut DESC, id DESC`,
    filtre.params
  );
  return lignes;
}

/** @returns {Promise<object|null>} */
async function trouverParId(id) {
  const [lignes] = await pool.execute(`SELECT ${COLONNES} FROM intervention WHERE id = ?`, [id]);
  return lignes[0] || null;
}

/**
 * Cherche l'intervention déjà liée à un rendez-vous (un rendez-vous n'a qu'une intervention).
 * @param {number} rdvId
 * @param {number} [exclureId] Intervention à ignorer (lors d'une modification)
 * @returns {Promise<object|null>}
 */
async function trouverParRendezVous(rdvId, exclureId = 0) {
  const [lignes] = await pool.execute(
    `SELECT ${COLONNES} FROM intervention WHERE rendez_vous_id = ? AND id <> ?`,
    [rdvId, exclureId]
  );
  return lignes[0] || null;
}

/** @returns {Promise<object>} L'intervention créée */
async function creer(d, utilisateurId) {
  const [resultat] = await pool.execute(
    `INSERT INTO intervention
       (description, date_debut, date_fin, statut, cout_estime, cout_final, notes, moto_id, rendez_vous_id, utilisateur_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.description, d.date_debut, d.date_fin, d.statut, d.cout_estime, d.cout_final, d.notes,
      d.moto_id, d.rendez_vous_id, utilisateurId]
  );
  return trouverParId(resultat.insertId);
}

/** Remplace les champs modifiables (le créateur `utilisateur_id` ne change pas). */
async function modifier(id, d) {
  await pool.execute(
    `UPDATE intervention SET description = ?, date_debut = ?, date_fin = ?, statut = ?, cout_estime = ?,
       cout_final = ?, notes = ?, moto_id = ?, rendez_vous_id = ?
     WHERE id = ?`,
    [d.description, d.date_debut, d.date_fin, d.statut, d.cout_estime, d.cout_final, d.notes,
      d.moto_id, d.rendez_vous_id, id]
  );
  return trouverParId(id);
}

async function supprimer(id) {
  await pool.execute('DELETE FROM intervention WHERE id = ?', [id]);
}

module.exports = { lister, trouverParId, trouverParRendezVous, creer, modifier, supprimer };
