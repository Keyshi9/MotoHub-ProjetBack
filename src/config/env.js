/**
 * @file    env.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Chargement et validation des variables d'environnement.
 *
 * Toute la configuration passe par ce module : aucune autre partie du code
 * ne lit `process.env` directement. Si une variable obligatoire manque,
 * l'application refuse de démarrer (échec rapide plutôt que bug plus tard).
 */
require('dotenv').config({ quiet: true });

/** Variables sans lesquelles l'API ne peut pas fonctionner. */
const OBLIGATOIRES = ['DB_USER', 'DB_NAME', 'JWT_SECRET'];

const manquantes = OBLIGATOIRES.filter((nom) => !process.env[nom]);
if (manquantes.length > 0) {
  throw new Error(
    `Variables d'environnement manquantes : ${manquantes.join(', ')} (voir .env.example)`
  );
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
};
