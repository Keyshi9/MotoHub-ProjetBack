/**
 * @file    creer-admin.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Crée le premier compte administrateur (POST /api/auth/register étant réservée aux admins).
 *
 * Usage : npm run creer-admin -- "Nom Prénom" email@exemple.ch MotDePasse123
 * Les mêmes règles de validation et le même hachage bcrypt que l'API s'appliquent.
 * Attention : un mot de passe passé en argument reste dans l'historique du terminal ;
 * à réserver à la mise en place (changez-le ensuite en production).
 */
const { pool } = require('../src/config/database');
const authService = require('../src/services/auth.service');
const { validerInscription } = require('../src/validators/auth.validator');

async function main() {
  const [nom, email, motDePasse] = process.argv.slice(2);
  if (!nom || !email || !motDePasse) {
    console.error('Usage : npm run creer-admin -- "Nom Prénom" email@exemple.ch MotDePasse');
    process.exitCode = 1;
    return;
  }

  const donnees = validerInscription({ nom, email, motDePasse, role: 'admin' });
  const admin = await authService.inscrire(donnees);
  console.log(`Administrateur créé : #${admin.id} ${admin.nom} <${admin.email}>`);
}

main()
  .catch((err) => {
    console.error(`Échec : ${err.message}`, err.details ? JSON.stringify(err.details) : '');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
