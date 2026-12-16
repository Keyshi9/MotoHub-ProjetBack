/**
 * @file    intervention.service.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Règles métier des interventions : RB-10 (moto existante, rendez-vous cohérent).
 *          Le statut (RB-10) et les montants (RB-11) sont contrôlés dans le validator.
 */
const AppError = require('../utils/AppError');
const interventionRepository = require('../repositories/intervention.repository');
const motoRepository = require('../repositories/moto.repository');
const rendezVousRepository = require('../repositories/rendezVous.repository');

/** @throws {AppError} 404 INTERVENTION_NOT_FOUND si l'intervention n'existe pas */
async function obtenir(id) {
  const intervention = await interventionRepository.trouverParId(id);
  if (!intervention) throw new AppError(404, 'INTERVENTION_NOT_FOUND', `Intervention ${id} introuvable.`);
  return intervention;
}

const lister = (filtres) => interventionRepository.lister(filtres);

/**
 * Applique les règles qui demandent la base de données.
 * @param {object} donnees Données validées
 * @param {number} [idCourant] Intervention en cours de modification (ignorée dans le contrôle du lien)
 * @throws {AppError} 404 MOTO_NOT_FOUND / APPOINTMENT_NOT_FOUND, 400 APPOINTMENT_MOTO_MISMATCH,
 *         409 APPOINTMENT_ALREADY_LINKED
 */
async function verifierRegles(donnees, idCourant = 0) {
  const moto = await motoRepository.trouverParId(donnees.moto_id);
  if (!moto) throw new AppError(404, 'MOTO_NOT_FOUND', `Moto ${donnees.moto_id} introuvable.`);

  if (donnees.rendez_vous_id === null) return;

  const rdv = await rendezVousRepository.trouverParId(donnees.rendez_vous_id);
  if (!rdv) {
    throw new AppError(404, 'APPOINTMENT_NOT_FOUND', `Rendez-vous ${donnees.rendez_vous_id} introuvable.`);
  }
  if (rdv.moto_id !== moto.id) {
    throw new AppError(
      400,
      'APPOINTMENT_MOTO_MISMATCH',
      `Le rendez-vous ${rdv.id} concerne la moto ${rdv.moto_id}, pas la moto ${moto.id}.`
    );
  }
  const deja = await interventionRepository.trouverParRendezVous(rdv.id, idCourant);
  if (deja) {
    throw new AppError(
      409,
      'APPOINTMENT_ALREADY_LINKED',
      `Le rendez-vous ${rdv.id} est déjà lié à l'intervention ${deja.id}.`
    );
  }
}

/** @param {number} utilisateurId Utilisateur connecté, enregistré comme créateur */
async function creer(donnees, utilisateurId) {
  await verifierRegles(donnees);
  return interventionRepository.creer(donnees, utilisateurId);
}

async function modifier(id, donnees) {
  await obtenir(id);
  await verifierRegles(donnees, id);
  return interventionRepository.modifier(id, donnees);
}

/** Supprime une intervention (aucune autre ressource n'en dépend). */
async function supprimer(id) {
  await obtenir(id);
  await interventionRepository.supprimer(id);
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
