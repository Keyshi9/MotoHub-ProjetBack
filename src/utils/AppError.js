/**
 * @file    AppError.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Erreur « métier » portant un statut HTTP et un code applicatif.
 *
 * Les services lèvent une AppError ; le middleware d'erreurs la convertit
 * en réponse JSON { status, code, message } (format du cahier des charges, §9).
 */
class AppError extends Error {
  /**
   * @param {number} status  Code HTTP (400, 401, 404, 409, ...)
   * @param {string} code    Code applicatif stable (ex. EMAIL_ALREADY_USED)
   * @param {string} message Message lisible pour le client de l'API
   * @param {object} [details] Détails optionnels (ex. champs invalides)
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = AppError;
