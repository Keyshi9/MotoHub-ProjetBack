/**
 * @file    database.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Pool de connexions MySQL partagé par toute l'application.
 *
 * Un pool réutilise les connexions ouvertes au lieu d'en créer une par
 * requête. Les repositories importent `pool` et exécutent leurs requêtes
 * préparées (paramètres `?`) : aucune valeur utilisateur n'est concaténée
 * dans le SQL, ce qui protège contre les injections SQL.
 */
const mysql = require('mysql2/promise');
const { db } = require('./env');

const pool = mysql.createPool({
  host: db.host,
  port: db.port,
  user: db.user,
  password: db.password,
  database: db.database,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // Dates renvoyées telles quelles par MySQL (« AAAA-MM-JJ HH:mm:ss »), sans conversion de fuseau.
  dateStrings: true,
});

/**
 * Vérifie que la base répond (utilisé au démarrage et par GET /api/health).
 * @returns {Promise<void>} Rejette la promesse si MySQL est injoignable.
 */
async function verifierConnexion() {
  await pool.query('SELECT 1');
}

module.exports = { pool, verifierConnexion };
