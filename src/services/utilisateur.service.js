/**
 * @file    utilisateur.service.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Gestion des comptes (EF-03) : consulter, modifier, supprimer. Réservé aux admins (routes).
 *
 * Deux garde-fous évitent de perdre l'accès à l'API : un admin ne peut ni supprimer son propre
 * compte, ni changer son propre rôle ; il reste donc toujours au moins un admin.
 */
const AppError = require('../utils/AppError');
const { hacher } = require('../utils/password');
const utilisateurRepository = require('../repositories/utilisateur.repository');

/** @throws {AppError} 404 USER_NOT_FOUND si le compte n'existe pas */
async function obtenir(id) {
  const utilisateur = await utilisateurRepository.trouverParId(id);
  if (!utilisateur) throw new AppError(404, 'USER_NOT_FOUND', `Utilisateur ${id} introuvable.`);
  return utilisateur;
}

const lister = (filtres) => utilisateurRepository.lister(filtres);

/**
 * @param {number} id Compte à modifier
 * @param {{nom, email, role, motDePasse}} donnees Données validées (role et motDePasse peuvent être null)
 * @param {number} utilisateurConnecteId Admin qui fait la demande
 * @throws {AppError} 409 CANNOT_CHANGE_OWN_ROLE, 409 EMAIL_ALREADY_USED
 */
async function modifier(id, donnees, utilisateurConnecteId) {
  const existant = await obtenir(id);
  const role = donnees.role || existant.role;

  if (id === utilisateurConnecteId && role !== existant.role) {
    throw new AppError(409, 'CANNOT_CHANGE_OWN_ROLE', 'Vous ne pouvez pas changer votre propre rôle.');
  }

  const autre = await utilisateurRepository.trouverParEmail(donnees.email);
  if (autre && autre.id !== id) {
    throw new AppError(409, 'EMAIL_ALREADY_USED', 'Cet e-mail est déjà utilisé.');
  }

  const motDePasseHash = donnees.motDePasse ? await hacher(donnees.motDePasse) : null; // RB-02
  try {
    return await utilisateurRepository.modifier(id, {
      nom: donnees.nom, email: donnees.email, role, motDePasseHash,
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'EMAIL_ALREADY_USED', 'Cet e-mail est déjà utilisé.');
    }
    throw err;
  }
}

/** @throws {AppError} 409 CANNOT_DELETE_SELF si l'admin vise son propre compte */
async function supprimer(id, utilisateurConnecteId) {
  await obtenir(id);
  if (id === utilisateurConnecteId) {
    throw new AppError(409, 'CANNOT_DELETE_SELF', 'Vous ne pouvez pas supprimer votre propre compte.');
  }
  await utilisateurRepository.supprimer(id);
}

module.exports = { lister, obtenir, modifier, supprimer };
