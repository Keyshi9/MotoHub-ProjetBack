/**
 * @file    server.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Démarrage : vérifie la connexion MySQL puis ouvre le port HTTP.
 */
const { port } = require('./config/env');
const { verifierConnexion } = require('./config/database');
const app = require('./app');

async function demarrer() {
  try {
    await verifierConnexion();
    console.log('Connexion MySQL OK');
  } catch (err) {
    console.error(`Connexion MySQL impossible : ${err.message}`);
    process.exit(1);
  }

  app.listen(port, () => {
    console.log(`MotoHub API démarrée sur http://localhost:${port}/api`);
  });
}

demarrer();
