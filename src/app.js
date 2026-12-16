/**
 * @file    app.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Construction de l'application Express (sans écouter sur un port).
 *
 * Séparé de server.js pour pouvoir importer `app` dans des tests plus tard.
 */
const path = require('node:path');
const express = require('express');
const routes = require('./routes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.disable('x-powered-by'); // ne pas annoncer la techno utilisée
app.use(express.json());     // lit les corps JSON → req.body

app.use('/api', routes);

// Interface de démonstration (HTML/CSS/JS) servie à la racine : http://localhost:3000/
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(notFound);           // aucune route ne correspond → 404 JSON
app.use(errorHandler);       // doit toujours être déclaré en dernier

module.exports = app;
