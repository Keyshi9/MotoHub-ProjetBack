/**
 * @file    rendezVous.service.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Règles métier des rendez-vous : RB-06 (client et moto existants), RB-07 (propriétaire),
 *          RB-08 (conflit de créneau). Les RB-08 (date valide) et RB-09 (statut) sont dans le validator.
 */
const AppError = require('../utils/AppError');
const rendezVousRepository = require('../repositories/rendezVous.repository');
const clientRepository = require('../repositories/client.repository');
const motoRepository = require('../repositories/moto.repository');

/** @throws {AppError} 404 APPOINTMENT_NOT_FOUND si le rendez-vous n'existe pas */
async function obtenir(id) {
  const rdv = await rendezVousRepository.trouverParId(id);
  if (!rdv) throw new AppError(404, 'APPOINTMENT_NOT_FOUND', `Rendez-vous ${id} introuvable.`);
  return rdv;
}

const lister = (filtres) => rendezVousRepository.lister(filtres);

/**
 * Applique les règles qui demandent la base de données.
 * @param {object} donnees Données validées
 * @param {number} [idCourant] Rendez-vous en cours de modification (ignoré dans le conflit)
 * @throws {AppError} 404 (RB-06), 400 CLIENT_MOTO_MISMATCH (RB-07), 409 APPOINTMENT_CONFLICT (RB-08)
 */
async function verifierRegles(donnees, idCourant = 0) {
  const client = await clientRepository.trouverParId(donnees.client_id);
  if (!client) throw new AppError(404, 'CLIENT_NOT_FOUND', `Client ${donnees.client_id} introuvable.`);

  const moto = await motoRepository.trouverParId(donnees.moto_id);
  if (!moto) throw new AppError(404, 'MOTO_NOT_FOUND', `Moto ${donnees.moto_id} introuvable.`);

  if (moto.client_id !== client.id) {
    throw new AppError(
      400,
      'CLIENT_MOTO_MISMATCH',
      `Le client ${client.id} n'est pas le propriétaire de la moto ${moto.id}.`
    );
  }

  if (await rendezVousRepository.trouverConflit(moto.id, donnees.date_heure, idCourant)) {
    throw new AppError(
      409,
      'APPOINTMENT_CONFLICT',
      `Cette moto a déjà un rendez-vous le ${donnees.date_heure}.`
    );
  }
}

/** @param {number} utilisateurId Utilisateur connecté, enregistré comme créateur */
async function creer(donnees, utilisateurId) {
  await verifierRegles(donnees);
  return rendezVousRepository.creer(donnees, utilisateurId);
}

async function modifier(id, donnees) {
  await obtenir(id);
  await verifierRegles(donnees, id);
  return rendezVousRepository.modifier(id, donnees);
}

/** Supprime un rendez-vous (une intervention liée est conservée, son lien passe à NULL). */
async function supprimer(id) {
  await obtenir(id);
  await rendezVousRepository.supprimer(id);
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
