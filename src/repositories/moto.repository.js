/**
 * @file    moto.repository.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Accès aux données de la table `moto` (SQL uniquement, requêtes préparées).
 */
const { pool } = require('../config/database');
const { creerFiltre, contient } = require('../utils/filtreSql');

const COLONNES = 'id, marque, modele, annee, immatriculation, numero_chassis, kilometrage, client_id';

/**
 * @param {{q?, marque?, modele?, immatriculation?, annee?, client_id?}} filtres Tous optionnels (EF-08)
 * @returns {Promise<object[]>} Motos triées par marque puis modèle
 */
async function lister({ q, marque, modele, immatriculation, annee, client_id: clientId } = {}) {
  const filtre = creerFiltre();
  if (q) {
    filtre.ajouter(
      '(marque LIKE ? OR modele LIKE ? OR immatriculation LIKE ? OR numero_chassis LIKE ?)',
      contient(q), contient(q), contient(q), contient(q)
    );
  }
  if (marque) filtre.ajouter('marque LIKE ?', contient(marque));
  if (modele) filtre.ajouter('modele LIKE ?', contient(modele));
  if (immatriculation) filtre.ajouter('immatriculation LIKE ?', contient(immatriculation));
  if (annee !== null && annee !== undefined) filtre.ajouter('annee = ?', annee);
  if (clientId !== null && clientId !== undefined) filtre.ajouter('client_id = ?', clientId);

  const [lignes] = await pool.execute(
    `SELECT ${COLONNES} FROM moto ${filtre.where} ORDER BY marque, modele, id`,
    filtre.params
  );
  return lignes;
}

/** @returns {Promise<object|null>} */
async function trouverParId(id) {
  const [lignes] = await pool.execute(`SELECT ${COLONNES} FROM moto WHERE id = ?`, [id]);
  return lignes[0] || null;
}

/** @returns {Promise<object|null>} La moto portant cette immatriculation (RB-04) */
async function trouverParImmatriculation(immatriculation) {
  const [lignes] = await pool.execute(`SELECT ${COLONNES} FROM moto WHERE immatriculation = ?`, [immatriculation]);
  return lignes[0] || null;
}

/** @returns {Promise<object|null>} La moto portant ce numéro de châssis (RB-04) */
async function trouverParChassis(numeroChassis) {
  const [lignes] = await pool.execute(`SELECT ${COLONNES} FROM moto WHERE numero_chassis = ?`, [numeroChassis]);
  return lignes[0] || null;
}

/** @returns {Promise<object>} La moto créée */
async function creer({ marque, modele, annee, immatriculation, numero_chassis: chassis, kilometrage, client_id: clientId }) {
  const [resultat] = await pool.execute(
    `INSERT INTO moto (marque, modele, annee, immatriculation, numero_chassis, kilometrage, client_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [marque, modele, annee, immatriculation, chassis, kilometrage, clientId]
  );
  return trouverParId(resultat.insertId);
}

/** Remplace les champs modifiables de la moto. @returns {Promise<object>} La moto à jour */
async function modifier(id, { marque, modele, annee, immatriculation, numero_chassis: chassis, kilometrage, client_id: clientId }) {
  await pool.execute(
    `UPDATE moto SET marque = ?, modele = ?, annee = ?, immatriculation = ?,
            numero_chassis = ?, kilometrage = ?, client_id = ? WHERE id = ?`,
    [marque, modele, annee, immatriculation, chassis, kilometrage, clientId, id]
  );
  return trouverParId(id);
}

async function supprimer(id) {
  await pool.execute('DELETE FROM moto WHERE id = ?', [id]);
}

/** @returns {Promise<{rendezVous: number, interventions: number}>} Dépendances qui bloquent la suppression (RB-13) */
async function compterDependances(id) {
  const [[rdv]] = await pool.execute('SELECT COUNT(*) AS total FROM rendez_vous WHERE moto_id = ?', [id]);
  const [[interventions]] = await pool.execute('SELECT COUNT(*) AS total FROM intervention WHERE moto_id = ?', [id]);
  return { rendezVous: rdv.total, interventions: interventions.total };
}

module.exports = {
  lister, trouverParId, trouverParImmatriculation, trouverParChassis,
  creer, modifier, supprimer, compterDependances,
};
