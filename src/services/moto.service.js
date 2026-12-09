/**
 * @file    moto.service.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Règles métier des motos : CRUD, RB-03/04/05 (client existant, unicités) et RB-13 (suppression).
 */
const AppError = require('../utils/AppError');
const motoRepository = require('../repositories/moto.repository');
const clientRepository = require('../repositories/client.repository');

/** @throws {AppError} 404 MOTO_NOT_FOUND si la moto n'existe pas */
async function obtenir(id) {
  const moto = await motoRepository.trouverParId(id);
  if (!moto) throw new AppError(404, 'MOTO_NOT_FOUND', `Moto ${id} introuvable.`);
  return moto;
}

const lister = (filtres) => motoRepository.lister(filtres);

/**
 * Vérifie les règles qui demandent la base : propriétaire existant (RB-03, RB-05)
 * puis immatriculation et châssis uniques (RB-04).
 * @param {object} donnees Données validées
 * @param {number} [idCourant] Moto en cours de modification (ignorée dans les unicités)
 */
async function verifierRegles(donnees, idCourant = 0) {
  if (!(await clientRepository.trouverParId(donnees.client_id))) {
    throw new AppError(404, 'CLIENT_NOT_FOUND', `Client ${donnees.client_id} introuvable : on ne peut pas lui rattacher de moto.`);
  }

  if (donnees.immatriculation) {
    const autre = await motoRepository.trouverParImmatriculation(donnees.immatriculation);
    if (autre && autre.id !== idCourant) {
      throw new AppError(409, 'IMMATRICULATION_ALREADY_USED', 'Cette immatriculation est déjà utilisée.');
    }
  }
  if (donnees.numero_chassis) {
    const autre = await motoRepository.trouverParChassis(donnees.numero_chassis);
    if (autre && autre.id !== idCourant) {
      throw new AppError(409, 'CHASSIS_ALREADY_USED', 'Ce numéro de châssis est déjà utilisé.');
    }
  }
}

async function creer(donnees) {
  await verifierRegles(donnees);
  return motoRepository.creer(donnees);
}

/**
 * Remplace les données d'une moto.
 * Changer de propriétaire est refusé si la moto a des rendez-vous : le MLD
 * répercuterait le nouveau client sur les anciens rendez-vous (historique faussé).
 * @throws {AppError} 404 si inconnue ; 409 OWNER_CHANGE_BLOCKED ; règles de verifierRegles
 */
async function modifier(id, donnees) {
  const existante = await obtenir(id);
  await verifierRegles(donnees, id);

  if (donnees.client_id !== existante.client_id) {
    const { rendezVous } = await motoRepository.compterDependances(id);
    if (rendezVous > 0) {
      throw new AppError(
        409,
        'OWNER_CHANGE_BLOCKED',
        `Changement de propriétaire impossible : cette moto a ${rendezVous} rendez-vous.`,
        { rendezVous }
      );
    }
  }
  return motoRepository.modifier(id, donnees);
}

/**
 * Supprime une moto, sauf si des rendez-vous ou interventions la référencent (RB-13).
 * @throws {AppError} 404 si inconnue ; 409 MOTO_HAS_DEPENDENCIES sinon
 */
async function supprimer(id) {
  await obtenir(id);

  const { rendezVous, interventions } = await motoRepository.compterDependances(id);
  if (rendezVous > 0 || interventions > 0) {
    throw new AppError(
      409,
      'MOTO_HAS_DEPENDENCIES',
      `Suppression impossible : cette moto a ${rendezVous} rendez-vous et ${interventions} intervention(s).`,
      { rendezVous, interventions }
    );
  }
  await motoRepository.supprimer(id);
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
