# MotoHub — API REST de gestion d'un garage moto

Projet Backend · CPNV Sainte-Croix · Classe SI-CA2a · Node.js + Express + MySQL

MotoHub est un backend (sans interface graphique obligatoire) qui expose, via une API REST en JSON, les données nécessaires au suivi d'un garage moto : **utilisateurs, clients, motos, rendez-vous et interventions**. L'accès est sécurisé par un jeton JWT et protégé par des rôles.

| | |
|---|---|
| Auteur | Sellé Sow (réalisation individuelle, ajustement soumis à l'approbation de l'enseignant) |
| Mandante | Violeta Seretan |
| Période | 4 novembre 2026 → 13 janvier 2027 |
| Charge | 36 périodes (27 h) |
| Méthode | Agile, 5 sprints, suivi avec **GitHub Project** : [MotoHub - Projet Backend (agile)](https://github.com/users/Keyshi9/projects/3) |
| Statut | En cours de réalisation — release visée : **v1.0** |

## Sommaire

1. [Documentation du dépôt](#documentation-du-dépôt)
2. [Objectifs et périmètre](#objectifs-et-périmètre)
3. [Technologies](#technologies)
4. [Modèle de données](#modèle-de-données)
5. [Règles métier](#règles-métier)
6. [Exigences fonctionnelles](#exigences-fonctionnelles)
7. [Endpoints](#endpoints)
8. [Gestion des erreurs](#gestion-des-erreurs)
9. [Planification](#planification)
10. [Grille d'évaluation](#grille-dévaluation)
11. [Livrables et échéances](#livrables-et-échéances)
12. [Exigences techniques de l'enseignant](#exigences-techniques-de-lenseignant)
13. [Critères d'acceptation](#critères-dacceptation)
14. [Risques](#risques)
15. [Évolutions futures](#évolutions-futures)
16. [Points d'attention](#points-dattention)
17. [Installation et utilisation](#installation-et-utilisation)

## Documentation du dépôt

| Document | Contenu |
|---|---|
| [`docs/cahier-des-charges.md`](docs/cahier-des-charges.md) | Cahier des charges MotoHub v1.0 (transcription complète du PDF) |
| [`docs/consignes-projet-backend.md`](docs/consignes-projet-backend.md) | Consignes de l'enseignant pour le Projet Backend |
| [`docs/mcd.md`](docs/mcd.md) | MCD (Merise) : schéma, dictionnaire des données, cardinalités ; PDF dans `docs/mcd/` |
| [`docs/mld.md`](docs/mld.md) | MLD : schéma relationnel MySQL, diagramme, dictionnaire des tables, clés étrangères |
| [`docs/grille-evaluation.md`](docs/grille-evaluation.md) | Grille d'évaluation du Projet Backend (66 points) et suivi des critères |
| [`docs/journal-de-travail.md`](docs/journal-de-travail.md) | Journal de travail (critère d'évaluation) |

## Objectifs et périmètre

**Objectif général** : concevoir et livrer une API REST fiable, documentée et testable pour centraliser la gestion d'un garage moto.

**Inclus**

- Authentification des utilisateurs (JWT) et contrôle des droits par rôle
- Gestion des clients, des motos, des rendez-vous et des interventions (CRUD)
- Gestion des relations entre entités, validation des données
- Gestion uniforme des erreurs
- Documentation des endpoints, tests manuels avec Postman, dépôt GitHub et README

**Exclus de la v1.0**

- Interface frontend complète, application mobile native
- Facturation, paiements, comptabilité
- Gestion avancée des stocks et pièces détachées
- Notifications SMS ou e-mail, synchronisation avec un agenda externe
- Multi-garages avancé
- Déploiement cloud de production

## Technologies

| Domaine | Choix |
|---|---|
| Backend | Node.js |
| Framework | Express |
| Base de données | MySQL |
| Architecture | API REST, échanges en JSON |
| Authentification | JWT Bearer |
| Mots de passe | Hachage (par exemple bcrypt) |
| Validation | Côté serveur |
| Erreurs | Gestion centralisée |
| Tests | Postman |
| Configuration | Variables d'environnement |
| Organisation du code | Séparation routes / contrôleurs / services / middlewares / accès aux données |

Les versions exactes des dépendances seront précisées dans ce README au fil du développement.

## Modèle de données

Cinq entités. Le **MCD** est dans [`docs/mcd.md`](docs/mcd.md) (PDF : [`docs/mcd/mcd-motohub.pdf`](docs/mcd/mcd-motohub.pdf)) ; le **MLD** est dans [`docs/mld.md`](docs/mld.md) (PDF à ajouter).

![MCD MotoHub](docs/mcd/mcd-motohub.svg)

| Entité | Rôle | Attributs principaux |
|---|---|---|
| Utilisateur | Compte autorisé à accéder à l'API | id, nom, e-mail, mot de passe haché, rôle, date de création |
| Client | Personne cliente du garage | id, nom, prénom, e-mail, téléphone, adresse, date de création |
| Moto | Véhicule appartenant à un client | id, marque, modèle, année, immatriculation, numéro de châssis, kilométrage, client_id |
| Rendez-vous | Créneau planifié pour une moto et un client | id, date et heure, motif, statut, notes, moto_id, client_id, utilisateur_id |
| Intervention | Travail réalisé ou à réaliser sur une moto | id, description, date de début, date de fin, statut, coût estimé, coût final, notes, moto_id, rendez_vous_id, utilisateur_id |

**Relations**

- Un Client possède 0..n Motos ; une Moto appartient à un seul Client.
- Un Client peut avoir 0..n Rendez-vous ; une Moto peut faire l'objet de 0..n Rendez-vous.
- Un Rendez-vous concerne une Moto et un Client et peut être créé par un Utilisateur.
- Une Moto possède 0..n Interventions ; un Rendez-vous peut être associé à 0..1 Intervention.
- Un Utilisateur peut créer ou gérer plusieurs Rendez-vous et Interventions.

Les clés étrangères et contraintes d'intégrité sont définies dans MySQL pour éviter les références orphelines.

## Règles métier

| ID | Règle |
|---|---|
| RB-01 | L'e-mail d'un utilisateur est unique. |
| RB-02 | Les mots de passe ne sont jamais stockés en clair. |
| RB-03 | Un client doit exister avant de lui rattacher une moto. |
| RB-04 | Immatriculation et numéro de châssis sont uniques lorsqu'ils sont renseignés. |
| RB-05 | Une moto ne peut pas être rattachée à un client inexistant. |
| RB-06 | Un rendez-vous référence un client et une moto existants. |
| RB-07 | Le client du rendez-vous est le propriétaire de la moto concernée. |
| RB-08 | Pas de rendez-vous avec une date invalide ; les conflits de créneau sont signalés lorsque la règle s'applique. |
| RB-09 | Le statut d'un rendez-vous est limité à des valeurs définies (ex. planifié, confirmé, réalisé, annulé). |
| RB-10 | Une intervention référence une moto existante ; son statut suit des valeurs autorisées (ex. ouverte, en cours, terminée, annulée). |
| RB-11 | Les montants et le kilométrage ne peuvent pas être négatifs. |
| RB-12 | Les ressources protégées exigent un JWT valide ; les opérations sensibles respectent les droits du rôle. |
| RB-13 | Une suppression respecte les dépendances référentielles et retourne une erreur explicite en cas de conflit. |

## Exigences fonctionnelles

| ID | Exigence | Description | Priorité |
|---|---|---|---|
| EF-01 | Authentification | Connexion et réception d'un jeton JWT | Haute |
| EF-02 | Autorisation | Vérification du jeton et du rôle avant une opération protégée | Haute |
| EF-03 | Utilisateurs | Consulter et gérer les comptes selon les droits | Moyenne |
| EF-04 | Clients | CRUD client | Haute |
| EF-05 | Motos | CRUD moto liée à un client | Haute |
| EF-06 | Rendez-vous | CRUD rendez-vous | Haute |
| EF-07 | Interventions | CRUD intervention | Haute |
| EF-08 | Recherche | Filtrer ou consulter par identifiant et critères utiles | Moyenne |
| EF-09 | Validation | Refuser les données absentes, invalides ou incohérentes | Haute |
| EF-10 | Erreurs | Codes HTTP et messages JSON cohérents | Haute |
| EF-11 | Documentation | Installation, variables, routes et exemples | Haute |
| EF-12 | Tests | Scénarios principaux vérifiés avec Postman | Haute |
| EF-13 | Versionnement | Code et livrables dans GitHub | Haute |
| EF-14 | Traçabilité | Documenter choix, limites et écarts | Moyenne |

## Endpoints

| Domaine | Méthode | Route | Usage | Protection |
|---|---|---|---|---|
| Auth | POST | `/api/auth/login` | Authentifier et retourner un JWT | Publique |
| Auth | POST | `/api/auth/register` | Créer un utilisateur | JWT + rôle admin (décision prise) |
| Clients | GET | `/api/clients` | Lister les clients | JWT |
| Clients | GET | `/api/clients/:id` | Consulter un client | JWT |
| Clients | POST | `/api/clients` | Créer un client | JWT |
| Clients | PUT | `/api/clients/:id` | Mettre à jour un client | JWT + rôle |
| Clients | DELETE | `/api/clients/:id` | Supprimer un client (sans dépendance bloquante) | JWT + rôle |
| Motos | GET | `/api/motos` | Lister les motos | JWT |
| Motos | GET | `/api/motos/:id` | Consulter une moto | JWT |
| Motos | POST | `/api/motos` | Créer une moto | JWT |
| Motos | PUT | `/api/motos/:id` | Modifier une moto | JWT + rôle |
| Motos | DELETE | `/api/motos/:id` | Supprimer une moto | JWT + rôle |
| Rendez-vous | GET | `/api/rendez-vous` | Lister les rendez-vous | JWT |
| Rendez-vous | GET | `/api/rendez-vous/:id` | Consulter un rendez-vous | JWT |
| Rendez-vous | POST | `/api/rendez-vous` | Créer un rendez-vous | JWT |
| Rendez-vous | PUT | `/api/rendez-vous/:id` | Modifier un rendez-vous | JWT + rôle |
| Rendez-vous | DELETE | `/api/rendez-vous/:id` | Annuler ou supprimer un rendez-vous | JWT + rôle |
| Interventions | GET | `/api/interventions` | Lister les interventions | JWT |
| Interventions | GET | `/api/interventions/:id` | Consulter une intervention | JWT |
| Interventions | POST | `/api/interventions` | Créer une intervention | JWT |
| Interventions | PUT | `/api/interventions/:id` | Modifier une intervention | JWT + rôle |
| Interventions | DELETE | `/api/interventions/:id` | Supprimer une intervention si autorisé | JWT + rôle |
| Utilisateurs | GET | `/api/utilisateurs` | Lister les comptes (sans mot de passe) | JWT + rôle admin (décision prise) |
| Utilisateurs | GET | `/api/utilisateurs/:id` | Consulter un compte | JWT + rôle admin |
| Utilisateurs | PUT | `/api/utilisateurs/:id` | Modifier nom, e-mail, rôle ou mot de passe | JWT + rôle admin |
| Utilisateurs | DELETE | `/api/utilisateurs/:id` | Supprimer un compte | JWT + rôle admin |

Les statuts définitifs, les droits précis par rôle et les schémas JSON seront figés ici et dans la documentation de l'API.

## Gestion des erreurs

| Code | Utilisation |
|---|---|
| 200 OK | Lecture ou mise à jour réussie (corps JSON) |
| 201 Created | Ressource créée |
| 204 No Content | Suppression réussie (sans corps) |
| 400 Bad Request | Données absentes, invalides ou JSON mal formé |
| 401 Unauthorized | Authentification absente, invalide ou jeton expiré |
| 403 Forbidden | Authentifié mais droits insuffisants |
| 404 Not Found | Ressource ou relation introuvable |
| 409 Conflict | Doublon, conflit de créneau ou contrainte d'intégrité |
| 500 Internal Server Error | Erreur interne, journalisée côté serveur sans détail sensible |

Format d'erreur JSON homogène recommandé : au minimum `status`, `code` et `message`, plus des détails de validation si nécessaire.

## Planification

Période : 4 nov. 2026 → 13 janv. 2027 · 36 périodes (27 h) · planification indicative, ajustable avec validation de l'enseignant.

| Sprint | Semaines | Objectif | Résultats attendus | Charge |
|---|---|---|---|---|
| Sprint 1 | 1–2 | Cadrage et structuration | Cadrage, analyse, périmètre, MCD initial, structure du projet, dépôt GitHub | 6 p. |
| Sprint 2 | 3–4 | Fondations techniques et sécurité | Schéma MySQL, modèles, connexion à la base, authentification JWT, sécurité des mots de passe | 8 p. |
| Sprint 3 | 5–6 | Ressources principales | Endpoints Clients et Motos, validations, règles métier, premiers tests Postman | 9 p. |
| Sprint 4 | 7 | Suivi opérationnel | Endpoints Rendez-vous et Interventions, gestion des erreurs, autorisations, intégration | 8 p. |
| Sprint 5 | 8 | Stabilisation et remise | Tests de bout en bout, README, collection Postman, MLD, nettoyage du code, préparation de la remise | 5 p. |

Le suivi détaillé (backlog, avancement par sprint) se fait dans le **GitHub Project** : [MotoHub - Projet Backend (agile)](https://github.com/users/Keyshi9/projects/3)

## Grille d'évaluation

Détail complet dans [`docs/grille-evaluation.md`](docs/grille-evaluation.md). Total : **66 points**.

| Catégorie | Points | Critères |
|---|---:|---|
| Qualité | 12 | Architecture, commentaires, documentation générée de l'API, indentation / mise en page |
| Codage | 6 | Pas de répétitions, nommage correct |
| Gestion | 12 | GitHub à jour, journal de travail, GitHub Project, stories et tests |
| Fonctionnalités | 24 | Sécurisation, MCD, MLD, **CRUD sur au moins 4 entités (12 pts)**, gestion des erreurs |
| Présentation | 12 | Déroulement, explication des fonctionnalités, réponses aux questions (méthode et technique) |

## Livrables et échéances

Échéances fixées par les consignes de l'enseignant :

| Livrable | Format | Support | Échéance |
|---|---|---|---|
| Cahier des charges | PDF | Teams | Semaine 1 |
| MCD | PDF | Teams | Semaine 2 |
| Lien GitHub | URL | Teams | Semaine 2 |
| MLD | PDF | Teams | Semaine 3 |
| Version 1.0 : API pleinement fonctionnelle et testable avec Postman | Release GitHub | GitHub | Semaine 7 |

Livrables complémentaires du cahier des charges : README, collection Postman (avec environnements/variables), code source Node.js/Express, scripts ou instructions MySQL, éléments de preuve des tests (résultats, captures).

## Exigences techniques de l'enseignant

- Chaque fichier a un **en-tête rempli**.
- Le code est **correctement commenté**.
- Respect des **conventions de nommage du langage** et des **conventions du CPNV** pour la modélisation de la base de données.
- Cas d'erreur traités : messages d'erreur, pas de bug bloquant.
- API **sécurisée** (gestion d'un token).
- Documentation de l'API générée à partir des commentaires du code : les consignes parlent d'une possibilité, mais la grille la note (3 points) — à considérer comme attendue.
- Utilisation de l'IA : comme aide et pour des points ponctuels uniquement ; l'IA n'écrit pas le code et ne réfléchit pas à la place de l'étudiant.
- Évaluation : voir la [grille d'évaluation](docs/grille-evaluation.md) (66 points).

## Critères d'acceptation

- [ ] L'installation est décrite et reproductible
- [ ] L'API démarre avec la configuration documentée
- [ ] La connexion MySQL fonctionne
- [ ] L'authentification JWT fonctionne
- [ ] Les mots de passe sont hachés
- [ ] Les routes Clients, Motos, Rendez-vous et Interventions sont disponibles
- [ ] Les relations et contraintes sont respectées
- [ ] Les entrées invalides sont rejetées
- [ ] Les autorisations sont appliquées
- [ ] Les codes HTTP attendus sont retournés
- [ ] Les erreurs sont lisibles et homogènes
- [ ] Les scénarios principaux sont vérifiés avec Postman
- [ ] Le README et la collection Postman sont exploitables
- [ ] Le dépôt GitHub contient la version remise
- [ ] Les livrables MCD et MLD sont cohérents avec la base
- [ ] La release v1.0 est identifiable
- [ ] Le périmètre reste compatible avec une réalisation individuelle (approbation de l'enseignant)

## Risques

| Risque | Mesure d'atténuation |
|---|---|
| Périmètre trop large | Réduire aux fonctionnalités prioritaires, validation régulière |
| Estimation de charge insuffisante | Suivi hebdomadaire, priorisation |
| Erreurs de modélisation | Revue du MCD/MLD avant l'implémentation |
| Failles d'authentification, mots de passe mal protégés | JWT, hachage, variables d'environnement, tests négatifs |
| Incohérences de données | Clés étrangères, contraintes, validations |
| Conflits de rendez-vous | Règle métier dédiée, tests de cas limites |
| Documentation incomplète | Rédaction progressive du README |
| Perte de code ou historique insuffisant | Commits réguliers, dépôt GitHub |
| Dépendance à une décision pédagogique | Signalement transparent de l'ajustement individuel, validation de l'enseignant |

## Évolutions futures

Hors périmètre v1.0 : interface web complète pour le personnel (seule une petite interface de démonstration est fournie, voir « Interface de démonstration »), application mobile, notifications e-mail/SMS, pièces et stock, devis/factures/paiements, historique détaillé du véhicule, rapports et indicateurs, calendrier synchronisé, multi-garages et permissions avancées, documentation OpenAPI/Swagger, tests automatisés et CI/CD, déploiement cloud sécurisé, journal d'audit.

## Points d'attention

Écarts et points à trancher repérés en croisant le cahier des charges et les consignes (à documenter dans le cadre de l'exigence EF-14) :

- **Projet individuel** : les consignes prévoient des groupes de 1 à 4 membres avec au moins une entité par membre ; MotoHub compte 5 entités pour 1 personne. L'ajustement est soumis à l'approbation de l'enseignant.
- **Échéance du MLD** : les consignes fixent le MLD à la **semaine 3**, alors que le planning du cahier des charges le place dans le Sprint 5 (semaine 8).
- **Échéance de la release v1.0** : les consignes demandent la release à la **semaine 7**, alors que le planning du cahier des charges prévoit la stabilisation et la remise en semaine 8 (Sprint 5).
- **Gestion des utilisateurs (EF-03)** : absente de la vue d'ensemble du cahier des charges ; routes `/api/utilisateurs` ajoutées (consulter, modifier, supprimer, réservées aux admins). Choix à faire valider.
- **`POST /api/auth/register`** : réservée aux administrateurs (le premier admin se crée avec `npm run creer-admin`).
- **Documentation de l'API** : facultative dans les consignes, mais notée dans la grille (3 points) : à produire.
- **Rôles, statuts et droits par rôle** : rôles `admin`/`employe`, statuts et droits décrits dans la section « Authentification et droits » ; à faire valider.

## Installation et utilisation

> Section complétée au fil des sprints (version finale au Sprint 5).

**Prérequis** : Node.js 20 ou plus (testé avec 24) et MySQL 8.0.16 ou plus (les contraintes `CHECK` du MLD en ont besoin).

**1. Installer les dépendances**

```bash
npm install
```

**2. Créer la base MySQL** (le script supprime puis recrée la base `motohub`)

```bash
mysql -u root -p < docs/mld/mld-motohub.sql
```

**3. Configurer l'environnement** : copier `.env.example` en `.env` et renseigner les valeurs.

| Variable | Rôle | Défaut |
|---|---|---|
| `PORT` | Port HTTP de l'API | `3000` |
| `DB_HOST`, `DB_PORT` | Serveur MySQL | `localhost`, `3306` |
| `DB_USER`, `DB_PASSWORD` | Compte MySQL | — (`DB_USER` obligatoire) |
| `DB_NAME` | Nom de la base | — (obligatoire : `motohub`) |
| `JWT_SECRET` | Secret de signature des JWT | — (obligatoire) |
| `JWT_EXPIRES_IN` | Durée de validité du JWT | `1h` |
| `BCRYPT_SALT_ROUNDS` | Coût du hachage des mots de passe | `10` |

**4. Démarrer l'API**

```bash
npm start        # ou : npm run dev (redémarrage automatique à chaque modification)
```

**5. Créer le premier administrateur** (`register` étant réservée aux admins, il faut un premier compte)

```bash
npm run creer-admin -- "Admin Garage" admin@motohub.local MotDePasse2026!
```

**6. Vérifier** : `GET http://localhost:3000/api/health` doit répondre `{"status":"ok","database":"up"}`.

**7. Données de démonstration (facultatif)** : `npm run donnees-demo` ajoute 4 clients, 4 motos, 5 rendez-vous, 4 interventions et un compte employé (`employe@motohub.local` / `Employe2026!`). Le script refuse de s'exécuter si la base contient déjà des clients.

### Interface de démonstration

Le cahier des charges ne demande pas d'interface graphique : MotoHub est une API. Une petite interface (HTML, CSS et JavaScript sans dépendance, dossier `public/`) permet toutefois de **voir toutes les fonctionnalités** sans Postman. Elle est servie par l'API : une fois `npm start` lancé, ouvrir **http://localhost:3000/** et se connecter.

- Tableau de bord : compteurs, rendez-vous à traiter, interventions en cours, chiffre d'affaires.
- Clients, Motos, Rendez-vous, Interventions : liste avec recherche et filtres, création, modification, suppression. Les erreurs de l'API (validation, règles métier, droits) s'affichent telles quelles, avec leur code.
- Utilisateurs (admin) : liste des comptes, création, modification (rôle, mot de passe), suppression.
- Les boutons suivent les droits : un employé ne voit ni « Supprimer » ni le menu « Utilisateurs » (l'API refuse de toute façon avec un 403).

Cette interface n'est qu'un outil de démonstration : l'évaluation porte sur l'API.

### Authentification et droits

1. `POST /api/auth/login` renvoie un jeton JWT (valable `JWT_EXPIRES_IN`).
2. Toutes les autres routes (sauf `/api/health`) exigent l'en-tête `Authorization: Bearer <jeton>`.
3. Droits par rôle (centralisés dans `src/config/droits.js`, choix à valider avec l'enseignant) :

| Opération | `employe` | `admin` |
|---|:---:|:---:|
| Lire (`GET`) et créer (`POST`) | oui | oui |
| Modifier (`PUT`) | oui | oui |
| Supprimer (`DELETE`) | non (403) | oui |
| Créer un compte (`POST /api/auth/register`) | non (403) | oui |
| Consulter, modifier, supprimer des comptes (`/api/utilisateurs`) | non (403) | oui |

### Endpoints disponibles

Format d'erreur : `{ "status", "code", "message", "details"? }`. Les dates s'écrivent `AAAA-MM-JJ HH:mm[:ss]`. Un `PUT` remplace la ressource (mêmes champs qu'à la création).

| Ressource | Routes | Filtres (`GET` liste) | Règles et erreurs principales |
|---|---|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/register` (admin) | — | 401 identifiants incorrects · 409 e-mail déjà utilisé (RB-01) · corps register : `{ nom, email, motDePasse, role? }` |
| Clients | `GET/POST /api/clients`, `GET/PUT/DELETE /api/clients/:id` | `q`, `email`, `telephone` | nom et prénom obligatoires · 409 à la suppression si le client a des motos ou rendez-vous (RB-13) |
| Motos | `GET/POST /api/motos`, `GET/PUT/DELETE /api/motos/:id` | `q`, `marque`, `modele`, `immatriculation`, `annee`, `client_id` | 404 client inexistant (RB-03/05) · 409 immatriculation ou châssis en double (RB-04) · 400 kilométrage négatif (RB-11) · 409 suppression ou changement de propriétaire si la moto a des rendez-vous |
| Rendez-vous | `GET/POST /api/rendez-vous`, `GET/PUT/DELETE /api/rendez-vous/:id` | `q` (motif, notes), `statut`, `client_id`, `moto_id`, `date`, `du`, `au` | 404 client ou moto inexistant (RB-06) · 400 le client n'est pas le propriétaire de la moto (RB-07) · 400 date invalide (RB-08) · 409 la moto a déjà un rendez-vous à cette date (RB-08) · statuts : `planifie`, `confirme`, `realise`, `annule` (RB-09) |
| Interventions | `GET/POST /api/interventions`, `GET/PUT/DELETE /api/interventions/:id` | `q` (description, notes), `statut`, `moto_id`, `client_id`, `rendez_vous_id`, `du`, `au` (date de début) | 404 moto ou rendez-vous inexistant (RB-10) · 400 le rendez-vous concerne une autre moto · 409 rendez-vous déjà lié à une intervention · 400 montant négatif ou à plus de 2 décimales (RB-11) · 400 date de fin avant la date de début · statuts : `ouverte`, `en_cours`, `terminee`, `annulee` (RB-10) · la suppression d'une moto est bloquée tant qu'elle a des interventions (RB-13) |
| Utilisateurs (admin) | `GET /api/utilisateurs`, `GET/PUT/DELETE /api/utilisateurs/:id` | `q` (nom, e-mail), `role` | 404 compte inexistant · 409 e-mail déjà utilisé · 409 un admin ne peut ni supprimer son compte ni changer son propre rôle (il reste toujours un admin) · `PUT` : `{ nom, email, role?, motDePasse? }`, le mot de passe est haché (RB-02) et jamais renvoyé |

Supprimer un compte ne supprime pas les rendez-vous ni les interventions qu'il a créés : leur créateur devient `null`. Le rôle étant relu en base à chaque requête, un changement de rôle ou une suppression de compte s'applique immédiatement, même avec un jeton déjà émis.

### Tests avec Postman

1. Importer `postman/motohub.postman_collection.json` et `postman/motohub.postman_environment.json`.
2. Sélectionner l'environnement « MotoHub - local » et vérifier `adminEmail` / `adminPassword` (le compte créé à l'étape 5).
3. Lancer la collection avec le **Runner**, dans l'ordre : le jeton et les identifiants créés (`clientId`, `motoId`, `rdvId`, `interventionId`…) sont mémorisés automatiquement. La collection couvre l'authentification et les droits, les Clients, Motos, Rendez-vous, Interventions et Utilisateurs, puis supprime ce qu'elle a créé.

Reste à faire :

- [ ] Exemples de requêtes et de réponses (succès et erreurs) pour toutes les routes
- [ ] Versions exactes des dépendances (voir `package.json` en attendant)
