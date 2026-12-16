/**
 * @file    donnees-demo.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Remplit la base avec quelques données d'exemple pour la démonstration (interface et Postman).
 *
 * Usage : npm run donnees-demo
 * Utilise les mêmes validations et règles métier que l'API (validators + services).
 * Refuse de s'exécuter si la base contient déjà des clients, pour ne rien mélanger à de vraies données.
 * Crée aussi un compte employé de démonstration : employe@motohub.local / Employe2026!
 */
const { pool } = require('../src/config/database');
const authService = require('../src/services/auth.service');
const clientService = require('../src/services/client.service');
const motoService = require('../src/services/moto.service');
const rendezVousService = require('../src/services/rendezVous.service');
const interventionService = require('../src/services/intervention.service');
const utilisateurRepository = require('../src/repositories/utilisateur.repository');
const { validerInscription } = require('../src/validators/auth.validator');
const { validerClient } = require('../src/validators/client.validator');
const { validerMoto } = require('../src/validators/moto.validator');
const { validerRendezVous } = require('../src/validators/rendezVous.validator');
const { validerIntervention } = require('../src/validators/intervention.validator');

async function main() {
  if ((await clientService.lister()).length > 0) {
    throw new Error('La base contient déjà des clients : données de démonstration non ajoutées.');
  }

  // Comptes : l'employé de démonstration (l'admin se crée avec `npm run creer-admin`).
  const employe = await authService.inscrire(
    validerInscription({ nom: 'Emma Employée', email: 'employe@motohub.local', motDePasse: 'Employe2026!', role: 'employe' })
  ).catch(async (err) => {
    if (err.code !== 'EMAIL_ALREADY_USED') throw err;
    return utilisateurRepository.trouverParEmail('employe@motohub.local');
  });

  const client = (d) => clientService.creer(validerClient(d));
  const moto = (d) => motoService.creer(validerMoto(d));
  const rdv = (d) => rendezVousService.creer(validerRendezVous(d), employe.id);
  const intervention = (d) => interventionService.creer(validerIntervention(d), employe.id);

  const lea = await client({ nom: 'Dupont', prenom: 'Léa', email: 'lea.dupont@mail.ch', telephone: '+41 79 123 45 67', adresse: 'Rue du Lac 12, 1450 Sainte-Croix' });
  const marc = await client({ nom: 'Martin', prenom: 'Marc', email: 'marc.martin@mail.ch', telephone: '+41 78 555 12 34', adresse: 'Avenue de la Gare 3, 1400 Yverdon-les-Bains' });
  const sofia = await client({ nom: 'Rossi', prenom: 'Sofia', email: 'sofia.rossi@mail.ch', telephone: '+41 76 222 33 44' });
  await client({ nom: 'Keller', prenom: 'Noah', email: 'noah.keller@mail.ch' });

  const mt07 = await moto({ marque: 'Yamaha', modele: 'MT-07', annee: 2021, immatriculation: 'VD 123456', numero_chassis: 'JYARM0000MR000001', kilometrage: 12400, client_id: lea.id });
  const gs = await moto({ marque: 'BMW', modele: 'R 1250 GS', annee: 2020, immatriculation: 'VD 654321', numero_chassis: 'WB10GS000LR000002', kilometrage: 31800, client_id: marc.id });
  const monster = await moto({ marque: 'Ducati', modele: 'Monster', annee: 2022, immatriculation: 'VD 111222', kilometrage: 6900, client_id: sofia.id });
  const cb = await moto({ marque: 'Honda', modele: 'CB500F', annee: 2019, immatriculation: 'VD 333444', kilometrage: 22100, client_id: marc.id });

  const r1 = await rdv({ date_heure: '2027-03-08 09:00', motif: 'Révision 12 000 km', statut: 'realise', moto_id: mt07.id, client_id: lea.id });
  const r2 = await rdv({ date_heure: '2027-03-15 14:00', motif: 'Remplacement des plaquettes', statut: 'confirme', moto_id: gs.id, client_id: marc.id });
  const r3 = await rdv({ date_heure: '2027-03-22 10:30', motif: 'Diagnostic bruit moteur', moto_id: monster.id, client_id: sofia.id });
  await rdv({ date_heure: '2027-03-29 16:00', motif: 'Changement de pneus', moto_id: cb.id, client_id: marc.id });
  await rdv({ date_heure: '2027-04-05 08:30', motif: 'Vidange et filtre', statut: 'annule', moto_id: mt07.id, client_id: lea.id });

  await intervention({ description: 'Révision complète : vidange, filtres, contrôle des niveaux', date_debut: '2027-03-08 09:15', date_fin: '2027-03-08 11:00', statut: 'terminee', cout_estime: 320, cout_final: 345.5, moto_id: mt07.id, rendez_vous_id: r1.id });
  await intervention({ description: 'Remplacement des plaquettes avant et arrière', date_debut: '2027-03-15 14:10', statut: 'en_cours', cout_estime: 280, moto_id: gs.id, rendez_vous_id: r2.id });
  await intervention({ description: 'Diagnostic du bruit moteur à froid', statut: 'ouverte', cout_estime: 150, notes: 'Client signale un cliquetis au démarrage.', moto_id: monster.id, rendez_vous_id: r3.id });
  await intervention({ description: 'Remplacement de la chaîne et des pignons', date_debut: '2027-02-20 10:00', date_fin: '2027-02-20 12:30', statut: 'terminee', cout_estime: 420, cout_final: 398, moto_id: cb.id });

  console.log('Données de démonstration ajoutées : 4 clients, 4 motos, 5 rendez-vous, 4 interventions.');
  console.log('Compte employé : employe@motohub.local / Employe2026!');
}

main()
  .catch((err) => {
    console.error(`Échec : ${err.message}`, err.details ? JSON.stringify(err.details) : '');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
