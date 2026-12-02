/**
 * @file    errorHandler.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Middleware d'erreurs : base minimale de la tâche #15 (EF-10).
 *
 * Renvoie toujours une erreur JSON { status, code, message[, details] }.
 * Les erreurs inattendues sont journalisées côté serveur et ne révèlent
 * aucun détail sensible au client (réponse 500 générique).
 * Reste à faire dans #15 : route 404 et erreurs MySQL génériques (FK, doublons).
 */
const AppError = require('../utils/AppError');

// Le paramètre `next` doit rester déclaré : Express reconnaît un middleware
// d'erreurs à ses 4 arguments.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const corps = { status: err.status, code: err.code, message: err.message };
    if (err.details) corps.details = err.details;
    return res.status(err.status).json(corps);
  }

  // Corps JSON mal formé (erreur levée par express.json()) : faute du client → 400.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      status: 400,
      code: 'INVALID_JSON',
      message: 'Le corps de la requête n’est pas un JSON valide.',
    });
  }

  console.error('Erreur inattendue :', err);
  return res.status(500).json({
    status: 500,
    code: 'INTERNAL_ERROR',
    message: 'Erreur interne du serveur.',
  });
}

module.exports = errorHandler;
