/**
 * @file    client.service.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Règles métier des clients : CRUD et suppression avec dépendances (EF-04, RB-13).
 */
const AppError = require('../utils/AppError');
const clientRepository = require('../repositories/client.repository');

/** @throws {AppError} 404 CLIENT_NOT_FOUND si le client n'existe pas */
async function obtenir(id) {
  const client = await clientRepository.trouverParId(id);
  if (!client) throw new AppError(404, 'CLIENT_NOT_FOUND', `Client ${id} introuvable.`);
  return client;
}

const lister = (filtres) => clientRepository.lister(filtres);

const creer = (donnees) => clientRepository.creer(donnees);

async function modifier(id, donnees) {
  await obtenir(id);
  return clientRepository.modifier(id, donnees);
}

/**
 * Supprime un client, sauf s'il possède encore des motos ou des rendez-vous (RB-13).
 * @throws {AppError} 404 si inconnu ; 409 CLIENT_HAS_DEPENDENCIES si des données en dépendent
 */
async function supprimer(id) {
  await obtenir(id);

  const [motos, rendezVous] = await Promise.all([
    clientRepository.compterMotos(id),
    clientRepository.compterRendezVous(id),
  ]);
  if (motos > 0 || rendezVous > 0) {
    throw new AppError(
      409,
      'CLIENT_HAS_DEPENDENCIES',
      `Suppression impossible : ce client possède ${motos} moto(s) et ${rendezVous} rendez-vous. Supprimez-les d'abord.`,
      { motos, rendezVous }
    );
  }
  await clientRepository.supprimer(id);
}

module.exports = { lister, obtenir, creer, modifier, supprimer };
