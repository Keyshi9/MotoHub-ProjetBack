/**
 * @file    notFound.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Dernier recours avant le gestionnaire d'erreurs : route inexistante → 404 JSON.
 */
const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `Route introuvable : ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
