/**
 * @file    filtreSql.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Construction d'une clause WHERE dynamique à partir de filtres optionnels (EF-08).
 *
 * Les valeurs passent toujours par des paramètres `?` : le SQL ajouté est
 * écrit par nous, jamais par l'utilisateur (pas d'injection possible).
 */

/**
 * @returns {{ajouter: Function, where: string, params: Array}}
 * @example
 *   const f = creerFiltre();
 *   if (marque) f.ajouter('marque LIKE ?', contient(marque));
 *   pool.execute(`SELECT * FROM moto ${f.where}`, f.params);
 */
function creerFiltre() {
  const conditions = [];
  const params = [];
  return {
    ajouter(sql, ...valeurs) {
      conditions.push(sql);
      params.push(...valeurs);
    },
    get where() {
      return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    },
    params,
  };
}

/** @returns {string} Motif LIKE « contient » (les caractères % _ \ saisis sont neutralisés) */
function contient(texte) {
  return `%${texte.replace(/[\\%_]/g, '\\$&')}%`;
}

module.exports = { creerFiltre, contient };
