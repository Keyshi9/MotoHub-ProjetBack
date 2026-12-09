/**
 * @file    errorHandler.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Gestion centralisée des erreurs (EF-10) : toute erreur sort en JSON { status, code, message[, details] }.
 *
 * Trois familles d'erreurs sont reconnues :
 *  1. AppError            : erreur volontaire levée par nos services (statut déjà choisi) ;
 *  2. JSON mal formé      : levée par express.json() → 400 ;
 *  3. erreurs MySQL       : filet de sécurité si une contrainte de la base est violée
 *                           malgré les vérifications des services (voir ERREURS_MYSQL).
 * Tout le reste est une erreur inattendue : journalisée côté serveur, réponse 500
 * générique sans aucun détail sensible.
 */
const AppError = require('../utils/AppError');

/** Code d'erreur MySQL → réponse HTTP (RB-13 : conflits explicites). */
const ERREURS_MYSQL = {
  ER_DUP_ENTRY: [409, 'DUPLICATE_ENTRY', 'Cette valeur existe déjà (doublon).'],
  ER_ROW_IS_REFERENCED_2: [409, 'RESOURCE_IN_USE', 'Suppression ou modification impossible : la ressource est utilisée ailleurs.'],
  ER_NO_REFERENCED_ROW_2: [404, 'RELATED_RESOURCE_NOT_FOUND', 'Une ressource référencée est introuvable.'],
  ER_CHECK_CONSTRAINT_VIOLATED: [400, 'CONSTRAINT_VIOLATION', 'Une valeur ne respecte pas les contraintes de la base.'],
  ER_DATA_TOO_LONG: [400, 'VALUE_TOO_LONG', 'Une valeur est trop longue.'],
};

/** Convertit une erreur quelconque en AppError, ou null si elle est inattendue. */
function convertir(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Le corps de la requête n’est pas un JSON valide.');
  }
  if (ERREURS_MYSQL[err.code]) return new AppError(...ERREURS_MYSQL[err.code]);
  return null;
}

// Les 4 paramètres sont obligatoires : Express reconnaît un middleware d'erreurs à son arité.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const erreur = convertir(err);

  if (!erreur) {
    console.error('Erreur inattendue :', err);
    return res.status(500).json({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'Erreur interne du serveur.',
    });
  }

  const corps = { status: erreur.status, code: erreur.code, message: erreur.message };
  if (erreur.details) corps.details = erreur.details;
  return res.status(erreur.status).json(corps);
}

module.exports = errorHandler;
