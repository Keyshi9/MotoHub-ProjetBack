/**
 * @file    app.js
 * @project MotoHub — API REST de gestion d'un garage moto
 * @author  Sellé Sow
 * @brief   Interface de démonstration : montre toutes les fonctionnalités de l'API (HTML/CSS/JS, sans dépendance).
 *
 * Organisation :
 *  1. outils (appel API, formats, échappement HTML)
 *  2. description de chaque ressource (colonnes, filtres, champs) : un seul moteur CRUD les affiche toutes
 *  3. écrans : connexion, cadre, tableau de bord, listes, formulaires
 *
 * Le jeton JWT est gardé dans sessionStorage (effacé à la fermeture de l'onglet).
 * Les droits (qui peut supprimer, qui voit les comptes) sont aussi vérifiés par l'API : ici on ne fait
 * que masquer les boutons inutiles.
 */
'use strict';

/* ======================================================================
 * 1. Outils
 * ====================================================================== */

const API = '/api';
const $ = (sel, racine = document) => racine.querySelector(sel);

/** Échappe le HTML : toute donnée venant de l'API passe par là avant d'être affichée. */
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const etat = {
  token: sessionStorage.getItem('token'),
  user: JSON.parse(sessionStorage.getItem('user') || 'null'),
  cache: { clients: [], motos: [], rdv: [] }, // pour afficher des noms à la place des identifiants
  filtres: {}, // filtres saisis, par ressource
};
const estAdmin = () => etat.user?.role === 'admin';

/** Erreur renvoyée par l'API : { status, code, message, details? }. */
class ErreurApi extends Error {
  constructor(statut, corps) {
    super(corps?.message || `Erreur ${statut}`);
    this.status = statut;
    this.code = corps?.code;
    this.details = corps?.details;
  }
}

async function api(methode, chemin, corps) {
  let reponse;
  try {
    reponse = await fetch(API + chemin, {
      method: methode,
      headers: {
        ...(corps !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(etat.token ? { Authorization: `Bearer ${etat.token}` } : {}),
      },
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    });
  } catch {
    throw new ErreurApi(0, { code: 'NETWORK', message: "Impossible de joindre l'API (le serveur est-il démarré ?)." });
  }
  const texte = await reponse.text();
  let json = null;
  try { json = texte ? JSON.parse(texte) : null; } catch { /* corps non JSON */ }
  if (!reponse.ok) {
    if (reponse.status === 401 && etat.token) deconnecter('Votre session a expiré ou le compte n\'existe plus.');
    throw new ErreurApi(reponse.status, json);
  }
  return json;
}

const fmtDateHeure = (s) => {
  if (!s) return '—';
  const [d, h = ''] = String(s).split(' ');
  const [a, m, j] = d.split('-');
  return `${j}.${m}.${a}${h ? ' ' + h.slice(0, 5) : ''}`;
};
const fmtMontant = (v) =>
  v === null || v === undefined ? '—' : new Intl.NumberFormat('fr-CH', { style: 'currency', currency: 'CHF' }).format(Number(v));
const fmtNombre = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('fr-CH'));

const STATUTS_RDV = { planifie: ['Planifié', 'bleu'], confirme: ['Confirmé', 'vert'], realise: ['Réalisé', 'gris'], annule: ['Annulé', 'rouge'] };
const STATUTS_INTERVENTION = { ouverte: ['Ouverte', 'bleu'], en_cours: ['En cours', 'orange'], terminee: ['Terminée', 'vert'], annulee: ['Annulée', 'rouge'] };
const ROLES = { admin: ['Administrateur', 'violet'], employe: ['Employé', 'gris'] };
const badge = (table, valeur) => {
  const [libelle, couleur] = table[valeur] || [valeur, 'gris'];
  return `<span class="badge ${couleur}">${esc(libelle)}</span>`;
};
const optionsDe = (table) => Object.entries(table).map(([v, [l]]) => ({ v, l }));

const nomClient = (id) => {
  const c = etat.cache.clients.find((x) => x.id === id);
  return c ? `${c.prenom} ${c.nom}` : `Client #${id}`;
};
const nomMoto = (id) => {
  const m = etat.cache.motos.find((x) => x.id === id);
  return m ? `${m.marque} ${m.modele}${m.immatriculation ? ' · ' + m.immatriculation : ''}` : `Moto #${id}`;
};

function toast(message, type = 'ok', detail = '') {
  const el = document.createElement('div');
  el.className = `toast ${type === 'ok' ? '' : 'erreur'}`;
  el.innerHTML = `${esc(message)}${detail ? `<small>${esc(detail)}</small>` : ''}`;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), type === 'ok' ? 3200 : 6500);
}

async function chargerRefs() {
  const [clients, motos, rdv] = await Promise.all([api('GET', '/clients'), api('GET', '/motos'), api('GET', '/rendez-vous')]);
  etat.cache = { clients, motos, rdv };
}

/* ======================================================================
 * 2. Description des ressources
 *    colonnes : { l: titre, f: (ligne) => html }
 *    filtres  : { k: paramètre d'URL, t: text | date | select, l: libellé, options?: () => [{v, l}] }
 *    champs   : { k, l, t: text | email | number | money | textarea | select | ref | datetime | password,
 *                 req?, pleine?, options?: (valeursDuFormulaire) => [{v, l}], defaut?, aide? }
 * ====================================================================== */

const optionsClients = () => etat.cache.clients.map((c) => ({ v: c.id, l: `${c.prenom} ${c.nom}` }));
const optionsMotos = () => etat.cache.motos.map((m) => ({ v: m.id, l: nomMoto(m.id) }));

const RESSOURCES = {
  clients: {
    titre: 'Clients', singulier: 'client', chemin: '/clients', icone: 'client',
    sous: 'Fiches des clients du garage. Un client ne peut être supprimé que s\'il n\'a ni moto ni rendez-vous (RB-13).',
    lib: (r) => `${r.prenom} ${r.nom}`,
    colonnes: [
      { l: 'Client', f: (r) => `<strong>${esc(r.prenom)} ${esc(r.nom)}</strong>` },
      { l: 'E-mail', f: (r) => esc(r.email || '—') },
      { l: 'Téléphone', f: (r) => esc(r.telephone || '—') },
      { l: 'Adresse', f: (r) => esc(r.adresse || '—') },
      { l: 'Motos', f: (r) => etat.cache.motos.filter((m) => m.client_id === r.id).length },
    ],
    filtres: [{ k: 'q', t: 'text', l: 'Rechercher (nom, prénom, e-mail)', large: true }],
    champs: [
      { k: 'prenom', l: 'Prénom', t: 'text', req: true },
      { k: 'nom', l: 'Nom', t: 'text', req: true },
      { k: 'email', l: 'E-mail', t: 'email' },
      { k: 'telephone', l: 'Téléphone', t: 'text', aide: 'Ex. : +41 79 123 45 67' },
      { k: 'adresse', l: 'Adresse', t: 'text', pleine: true },
    ],
  },

  motos: {
    titre: 'Motos', singulier: 'moto', f: true, chemin: '/motos', icone: 'moto',
    sous: 'Chaque moto appartient à un client. L\'immatriculation et le numéro de châssis sont uniques (RB-04).',
    lib: (r) => nomMoto(r.id),
    colonnes: [
      { l: 'Moto', f: (r) => `<strong>${esc(r.marque)} ${esc(r.modele)}</strong>` },
      { l: 'Immatriculation', f: (r) => esc(r.immatriculation || '—') },
      { l: 'Année', f: (r) => esc(r.annee ?? '—') },
      { l: 'Kilométrage', f: (r) => `${fmtNombre(r.kilometrage)} km` },
      { l: 'Propriétaire', f: (r) => esc(nomClient(r.client_id)) },
    ],
    filtres: [
      { k: 'q', t: 'text', l: 'Rechercher (marque, modèle, plaque)', large: true },
      { k: 'client_id', t: 'select', l: 'Propriétaire', options: optionsClients },
    ],
    champs: [
      { k: 'marque', l: 'Marque', t: 'text', req: true },
      { k: 'modele', l: 'Modèle', t: 'text', req: true },
      { k: 'annee', l: 'Année', t: 'number', min: 1885 },
      { k: 'kilometrage', l: 'Kilométrage (km)', t: 'number', min: 0, aide: 'Ne peut pas être négatif (RB-11)' },
      { k: 'immatriculation', l: 'Immatriculation', t: 'text', aide: 'Mise en forme automatique : « vd123456 » → « VD 123456 »' },
      { k: 'numero_chassis', l: 'Numéro de châssis', t: 'text' },
      { k: 'client_id', l: 'Propriétaire', t: 'ref', req: true, pleine: true, options: optionsClients },
    ],
  },

  'rendez-vous': {
    titre: 'Rendez-vous', singulier: 'rendez-vous', chemin: '/rendez-vous', icone: 'calendrier',
    sous: 'Une moto ne peut pas avoir deux rendez-vous au même instant (RB-08) ; le client doit en être le propriétaire (RB-07).',
    lib: (r) => `${fmtDateHeure(r.date_heure)} — ${r.motif}`,
    colonnes: [
      { l: 'Date et heure', f: (r) => `<strong>${fmtDateHeure(r.date_heure)}</strong>` },
      { l: 'Motif', f: (r) => esc(r.motif) },
      { l: 'Moto', f: (r) => esc(nomMoto(r.moto_id)) },
      { l: 'Client', f: (r) => esc(nomClient(r.client_id)) },
      { l: 'Statut', f: (r) => badge(STATUTS_RDV, r.statut) },
    ],
    filtres: [
      { k: 'q', t: 'text', l: 'Rechercher (motif, notes)', large: true },
      { k: 'statut', t: 'select', l: 'Statut', options: () => optionsDe(STATUTS_RDV) },
      { k: 'client_id', t: 'select', l: 'Client', options: optionsClients },
      { k: 'du', t: 'date', l: 'Du' },
      { k: 'au', t: 'date', l: 'Au' },
    ],
    champs: [
      { k: 'date_heure', l: 'Date et heure', t: 'datetime', req: true },
      { k: 'statut', l: 'Statut', t: 'select', sansVide: true, defaut: 'planifie', options: () => optionsDe(STATUTS_RDV) },
      { k: 'motif', l: 'Motif', t: 'text', req: true, pleine: true },
      { k: 'client_id', l: 'Client', t: 'ref', req: true, options: optionsClients },
      {
        k: 'moto_id', l: 'Moto', t: 'ref', req: true,
        aide: 'Seules les motos du client choisi sont proposées',
        options: (v) => etat.cache.motos.filter((m) => !v.client_id || String(m.client_id) === String(v.client_id)).map((m) => ({ v: m.id, l: nomMoto(m.id) })),
      },
      { k: 'notes', l: 'Notes', t: 'textarea', pleine: true },
    ],
  },

  interventions: {
    titre: 'Interventions', singulier: 'intervention', f: true, chemin: '/interventions', icone: 'intervention',
    sous: 'Travaux réalisés ou à réaliser sur une moto, éventuellement liés à un rendez-vous (RB-10). Les montants ne peuvent pas être négatifs (RB-11).',
    lib: (r) => `${r.description.slice(0, 50)}`,
    colonnes: [
      { l: 'Description', f: (r) => `<strong>${esc(r.description.length > 60 ? r.description.slice(0, 60) + '…' : r.description)}</strong>` },
      { l: 'Moto', f: (r) => esc(nomMoto(r.moto_id)) },
      { l: 'Statut', f: (r) => badge(STATUTS_INTERVENTION, r.statut) },
      { l: 'Début', f: (r) => fmtDateHeure(r.date_debut) },
      { l: 'Estimé', f: (r) => `<span class="num">${fmtMontant(r.cout_estime)}</span>` },
      { l: 'Final', f: (r) => `<span class="num">${fmtMontant(r.cout_final)}</span>` },
    ],
    filtres: [
      { k: 'q', t: 'text', l: 'Rechercher (description, notes)', large: true },
      { k: 'statut', t: 'select', l: 'Statut', options: () => optionsDe(STATUTS_INTERVENTION) },
      { k: 'moto_id', t: 'select', l: 'Moto', options: optionsMotos },
      { k: 'du', t: 'date', l: 'Début du' },
      { k: 'au', t: 'date', l: 'Début au' },
    ],
    champs: [
      { k: 'description', l: 'Description', t: 'textarea', req: true, pleine: true },
      { k: 'moto_id', l: 'Moto', t: 'ref', req: true, options: optionsMotos },
      {
        k: 'rendez_vous_id', l: 'Rendez-vous lié', t: 'ref', aide: 'Facultatif — un rendez-vous n\'a qu\'une intervention',
        options: (v) => etat.cache.rdv.filter((r) => v.moto_id && String(r.moto_id) === String(v.moto_id)).map((r) => ({ v: r.id, l: `${fmtDateHeure(r.date_heure)} · ${r.motif}` })),
      },
      { k: 'statut', l: 'Statut', t: 'select', sansVide: true, defaut: 'ouverte', options: () => optionsDe(STATUTS_INTERVENTION) },
      { k: 'date_debut', l: 'Début', t: 'datetime' },
      { k: 'date_fin', l: 'Fin', t: 'datetime' },
      { k: 'cout_estime', l: 'Coût estimé (CHF)', t: 'money' },
      { k: 'cout_final', l: 'Coût final (CHF)', t: 'money' },
      { k: 'notes', l: 'Notes', t: 'textarea', pleine: true },
    ],
  },

  utilisateurs: {
    titre: 'Utilisateurs', singulier: 'compte', chemin: '/utilisateurs', creerChemin: '/auth/register', icone: 'bouclier', adminSeulement: true,
    sous: 'Gestion des comptes, réservée aux administrateurs. Un admin ne peut ni supprimer son compte ni changer son propre rôle.',
    lib: (r) => r.nom,
    colonnes: [
      { l: 'Nom', f: (r) => `<strong>${esc(r.nom)}</strong>${r.id === etat.user?.id ? ' <span class="muet">(vous)</span>' : ''}` },
      { l: 'E-mail', f: (r) => esc(r.email) },
      { l: 'Rôle', f: (r) => badge(ROLES, r.role) },
      { l: 'Créé le', f: (r) => fmtDateHeure(r.date_creation) },
    ],
    filtres: [
      { k: 'q', t: 'text', l: 'Rechercher (nom, e-mail)', large: true },
      { k: 'role', t: 'select', l: 'Rôle', options: () => optionsDe(ROLES) },
    ],
    champs: [
      { k: 'nom', l: 'Nom', t: 'text', req: true },
      { k: 'email', l: 'E-mail', t: 'email', req: true },
      { k: 'role', l: 'Rôle', t: 'select', sansVide: true, defaut: 'employe', options: () => optionsDe(ROLES) },
      { k: 'motDePasse', l: 'Mot de passe', t: 'password', reqCreation: true, aide: '8 à 72 caractères. En modification : laisser vide pour ne pas le changer.' },
    ],
    peutSupprimer: (r) => r.id !== etat.user?.id,
  },
};

const NAVIGATION = [
  ['tableau', 'Tableau de bord', 'grille'],
  ['clients', 'Clients', 'client'],
  ['motos', 'Motos', 'moto'],
  ['rendez-vous', 'Rendez-vous', 'calendrier'],
  ['interventions', 'Interventions', 'intervention'],
  ['utilisateurs', 'Utilisateurs', 'bouclier'],
];

const ICONES = {
  grille: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  client: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  moto: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9L9 6H7"/>',
  calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  intervention: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8 12h8M8 16h5"/>',
  bouclier: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
};
const icone = (nom) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[nom]}</svg>`;
const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#f97316"/><path d="M7 21l5-9h6l3 5h4" stroke="#0f1b2d" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="22" r="2.2" fill="#0f1b2d"/><circle cx="24" cy="22" r="2.2" fill="#0f1b2d"/></svg>`;

/* ======================================================================
 * 3. Écrans
 * ====================================================================== */

/** Pastille « API connectée » (appelle GET /api/health, route publique). */
async function majEtatApi() {
  const zones = document.querySelectorAll('[data-etat-api]');
  try {
    const r = await fetch(`${API}/health`);
    const ok = r.ok && (await r.json()).database === 'up';
    zones.forEach((z) => { z.innerHTML = `<span class="point ${ok ? 'ok' : 'ko'}"></span>${ok ? 'API et base de données connectées' : 'Base de données injoignable'}`; });
  } catch {
    zones.forEach((z) => { z.innerHTML = '<span class="point ko"></span>API injoignable'; });
  }
}

function deconnecter(message) {
  sessionStorage.clear();
  etat.token = null;
  etat.user = null;
  location.hash = '';
  afficherConnexion(message);
}

function afficherConnexion(message = '') {
  $('#app').innerHTML = `
    <main class="connexion">
      <form class="connexion-carte" id="form-connexion" novalidate>
        <div class="logo">${LOGO}<span>MotoHub<small>Gestion de garage moto</small></span></div>
        <h1>Connexion</h1>
        <p>Connectez-vous avec votre compte pour accéder à l'API.</p>
        <div class="bandeau erreur" id="erreur-connexion" ${message ? '' : 'hidden'}>${esc(message)}</div>
        <div class="champ" style="margin-bottom:12px">
          <label for="email">Adresse e-mail</label>
          <input id="email" name="email" type="email" autocomplete="username" placeholder="admin@motohub.local" required autofocus>
        </div>
        <div class="champ" style="margin-bottom:18px">
          <label for="mdp">Mot de passe</label>
          <input id="mdp" name="mdp" type="password" autocomplete="current-password" required>
        </div>
        <button class="btn" style="width:100%" type="submit">Se connecter</button>
        <div class="etat-api" data-etat-api></div>
      </form>
    </main>`;
  majEtatApi();
  $('#form-connexion').addEventListener('submit', async (e) => {
    e.preventDefault();
    const bouton = $('button', e.target);
    const bandeau = $('#erreur-connexion');
    bandeau.hidden = true;
    bouton.disabled = true;
    try {
      const rep = await api('POST', '/auth/login', { email: $('#email').value.trim(), motDePasse: $('#mdp').value });
      etat.token = rep.token;
      etat.user = rep.utilisateur;
      sessionStorage.setItem('token', rep.token);
      sessionStorage.setItem('user', JSON.stringify(rep.utilisateur));
      demarrer();
    } catch (err) {
      bandeau.textContent = err.code === 'INVALID_CREDENTIALS' ? 'E-mail ou mot de passe incorrect.' : err.message;
      bandeau.hidden = false;
    } finally {
      bouton.disabled = false;
    }
  });
}

function demarrer() {
  const initiales = etat.user.nom.split(/\s+/).map((m) => m[0]).slice(0, 2).join('').toUpperCase();
  $('#app').innerHTML = `
    <div class="cadre">
      <nav class="lateral" aria-label="Navigation principale">
        <div class="logo">${LOGO}<span>MotoHub<small>Gestion de garage</small></span></div>
        <div class="nav-titre">Menu</div>
        ${NAVIGATION.filter(([id]) => id !== 'utilisateurs' || estAdmin()).map(([id, nom, ic]) => `<a href="#/${id}" data-nav="${id}">${icone(ic)}${nom}</a>`).join('')}
        <div class="bas">API REST · Node.js + MySQL</div>
      </nav>
      <div class="principal">
        <header class="entete">
          <div class="etat-api" data-etat-api></div>
          <div class="utilisateur">
            <div class="qui"><strong>${esc(etat.user.nom)}</strong><br><small>${esc(ROLES[etat.user.role]?.[0] || etat.user.role)}</small></div>
            <div class="avatar">${esc(initiales)}</div>
            <button class="btn secondaire" id="deconnexion">Déconnexion</button>
          </div>
        </header>
        <main class="contenu" id="contenu"></main>
      </div>
    </div>`;
  $('#deconnexion').addEventListener('click', () => deconnecter());
  majEtatApi();
  routeur();
}

async function routeur() {
  if (!etat.token) return;
  let id = location.hash.replace(/^#\//, '') || 'tableau';
  if (id !== 'tableau' && !RESSOURCES[id]) id = 'tableau';
  if (RESSOURCES[id]?.adminSeulement && !estAdmin()) id = 'tableau';
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('actif', a.dataset.nav === id));
  const zone = $('#contenu');
  if (!zone) return;
  zone.innerHTML = '<p class="muet">Chargement…</p>';
  try {
    if (id === 'tableau') await vueTableauDeBord(zone);
    else await vueListe(zone, id);
  } catch (err) {
    if (err.status !== 401) zone.innerHTML = `<div class="bandeau erreur">${esc(err.message)}${err.code ? ` <code>${esc(err.code)}</code>` : ''}</div>`;
  }
}

/* ---------- Tableau de bord ---------- */

async function vueTableauDeBord(zone) {
  const [clients, motos, rdv, interventions] = await Promise.all([
    api('GET', '/clients'), api('GET', '/motos'), api('GET', '/rendez-vous'), api('GET', '/interventions'),
  ]);
  etat.cache = { clients, motos, rdv };

  const rdvATraiter = rdv.filter((r) => ['planifie', 'confirme'].includes(r.statut));
  const enCours = interventions.filter((i) => ['ouverte', 'en_cours'].includes(i.statut));
  const terminees = interventions.filter((i) => i.statut === 'terminee');
  const chiffre = terminees.reduce((somme, i) => somme + Number(i.cout_final || 0), 0);

  const carte = (etiquette, valeur, detail, lien) =>
    `<a class="carte stat" href="#/${lien}" style="text-decoration:none;color:inherit"><div class="etiquette">${etiquette}</div><div class="valeur">${valeur}</div><div class="detail">${detail}</div></a>`;

  zone.innerHTML = `
    <div class="titre-page"><div><h1>Tableau de bord</h1><p>Bonjour ${esc(etat.user.nom.split(' ')[0])}, voici l'activité du garage.</p></div></div>
    <div class="stats">
      ${carte('Clients', clients.length, 'fiches enregistrées', 'clients')}
      ${carte('Motos', motos.length, 'véhicules suivis', 'motos')}
      ${carte('Rendez-vous à traiter', rdvATraiter.length, 'planifiés ou confirmés', 'rendez-vous')}
      ${carte('Interventions en cours', enCours.length, 'ouvertes ou en cours', 'interventions')}
      ${carte('Chiffre d\'affaires', fmtMontant(chiffre), `${terminees.length} intervention(s) terminée(s)`, 'interventions')}
    </div>
    <div class="deux-colonnes">
      <section class="carte">
        <div class="carte-entete"><h2>Rendez-vous à traiter</h2><a class="btn-lien" href="#/rendez-vous">Tout voir</a></div>
        ${rdvATraiter.length ? `<div class="defile"><table class="tableau"><tbody>${rdvATraiter.slice(0, 6).map((r) =>
          `<tr><td><strong>${fmtDateHeure(r.date_heure)}</strong><br><span class="muet">${esc(r.motif)}</span></td><td>${esc(nomMoto(r.moto_id))}</td><td>${badge(STATUTS_RDV, r.statut)}</td></tr>`).join('')}</tbody></table></div>`
          : '<div class="vide">Aucun rendez-vous à traiter.</div>'}
      </section>
      <section class="carte">
        <div class="carte-entete"><h2>Interventions en cours</h2><a class="btn-lien" href="#/interventions">Tout voir</a></div>
        ${enCours.length ? `<div class="defile"><table class="tableau"><tbody>${enCours.slice(0, 6).map((i) =>
          `<tr><td><strong>${esc(i.description.length > 45 ? i.description.slice(0, 45) + '…' : i.description)}</strong><br><span class="muet">${esc(nomMoto(i.moto_id))}</span></td><td>${badge(STATUTS_INTERVENTION, i.statut)}</td><td class="num">${fmtMontant(i.cout_estime)}</td></tr>`).join('')}</tbody></table></div>`
          : '<div class="vide">Aucune intervention en cours.</div>'}
      </section>
    </div>`;
}

/* ---------- Liste d'une ressource ---------- */

async function vueListe(zone, nom) {
  const R = RESSOURCES[nom];
  await chargerRefs();
  etat.filtres[nom] ||= {};
  const f = etat.filtres[nom];

  const champFiltre = (x) => {
    const valeur = f[x.k] ?? '';
    const entree = x.t === 'select'
      ? `<select data-filtre="${x.k}"><option value="">Tous</option>${x.options().map((o) => `<option value="${esc(o.v)}" ${String(o.v) === String(valeur) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`
      : `<input data-filtre="${x.k}" type="${x.t === 'date' ? 'date' : 'search'}" value="${esc(valeur)}" placeholder="${x.t === 'text' ? 'Tapez pour filtrer…' : ''}">`;
    return `<div class="champ ${x.large ? 'large' : ''}"><label>${esc(x.l)}</label>${entree}</div>`;
  };

  zone.innerHTML = `
    <div class="titre-page">
      <div><h1>${R.titre}</h1><p>${esc(R.sous)}</p></div>
      <button class="btn" id="nouveau">+ ${accord(R, 'Nouveau', 'Nouvelle')} ${esc(R.singulier)}</button>
    </div>
    <section class="carte">
      <div class="filtres">${R.filtres.map(champFiltre).join('')}</div>
      <div id="resultats"></div>
    </section>`;

  const resultats = $('#resultats');

  async function recharger() {
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) params.set(k, v); });
    const qs = params.toString();
    let lignes;
    try {
      lignes = await api('GET', R.chemin + (qs ? `?${qs}` : ''));
    } catch (err) {
      resultats.innerHTML = `<div class="bandeau erreur" style="margin:14px">${esc(err.message)}${err.details ? ' — ' + esc(err.details.map((d) => `${d.champ} : ${d.message}`).join(' ; ')) : ''}</div>`;
      return;
    }
    if (!lignes.length) {
      resultats.innerHTML = `<div class="vide">${accord(R, 'Aucun', 'Aucune')} ${esc(R.singulier)} ne correspond${Object.values(f).some(Boolean) ? ' aux filtres' : ' pour l\'instant'}.</div>`;
      return;
    }
    const peutSupprimer = (r) => estAdmin() && (R.peutSupprimer ? R.peutSupprimer(r) : true);
    resultats.innerHTML = `
      <div class="defile"><table class="tableau">
        <thead><tr>${R.colonnes.map((c) => `<th>${c.l}</th>`).join('')}<th></th></tr></thead>
        <tbody>${lignes.map((r) => `<tr>${R.colonnes.map((c) => `<td>${c.f(r)}</td>`).join('')}
          <td class="actions"><button class="btn-lien" data-act="edit" data-id="${r.id}">Modifier</button>${peutSupprimer(r) ? `<button class="btn-lien danger" data-act="del" data-id="${r.id}">Supprimer</button>` : ''}</td></tr>`).join('')}
        </tbody></table></div>
      <div class="pied-tableau">${lignes.length} résultat${lignes.length > 1 ? 's' : ''}</div>`;
    resultats.onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const ligne = lignes.find((x) => x.id === Number(b.dataset.id));
      if (b.dataset.act === 'edit') ouvrirFormulaire(nom, ligne, recharger);
      else confirmerSuppression(nom, ligne, recharger);
    };
  }

  let minuterie;
  zone.querySelectorAll('[data-filtre]').forEach((el) => {
    el.addEventListener('input', () => {
      f[el.dataset.filtre] = el.value.trim();
      clearTimeout(minuterie);
      minuterie = setTimeout(recharger, 250);
    });
  });
  $('#nouveau').addEventListener('click', () => ouvrirFormulaire(nom, null, recharger));
  await recharger();
}

/* ---------- Formulaire de création / modification ---------- */

const dialogue = () => $('#dialogue');
/** Accord en genre : accord(R, 'Nouveau', 'Nouvelle'). */
const accord = (R, masculin, feminin) => (R.f ? feminin : masculin);
const Majuscule = (t) => t[0].toUpperCase() + t.slice(1);
function ouvrirDialogue(html) {
  dialogue().innerHTML = html;
  if (!dialogue().open) dialogue().showModal();
}
const fermerDialogue = () => dialogue().open && dialogue().close();
document.addEventListener('click', (e) => {
  if (e.target === dialogue() || e.target.closest('[data-fermer]')) fermerDialogue();
});

const versFormulaire = (champ, valeur, edition) => {
  if (valeur === null || valeur === undefined) return edition ? '' : (champ.defaut ?? '');
  return champ.t === 'datetime' ? String(valeur).replace(' ', 'T').slice(0, 16) : String(valeur);
};

function remplirSelect(select, options, courant, sansVide) {
  const vide = sansVide ? '' : '<option value="">— Aucun —</option>';
  select.innerHTML = vide + options.map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join('');
  if (options.some((o) => String(o.v) === String(courant))) select.value = String(courant);
  else if (!sansVide) select.value = '';
}

function lireFormulaire(form, champs) {
  const corps = {};
  for (const c of champs) {
    const brut = form.elements[c.k].value.trim();
    if (brut === '') {
      if (c.t !== 'password') corps[c.k] = null; // un mot de passe vide = inchangé
      continue;
    }
    if (['number', 'money', 'ref'].includes(c.t)) corps[c.k] = Number(brut);
    else if (c.t === 'datetime') corps[c.k] = brut.replace('T', ' ');
    else corps[c.k] = brut;
  }
  return corps;
}

function ouvrirFormulaire(nom, ligne, apres) {
  const R = RESSOURCES[nom];
  const edition = Boolean(ligne);
  const champsHtml = R.champs.map((c) => {
    const requis = c.req || (c.reqCreation && !edition);
    const lib = `<label for="f-${c.k}">${esc(c.l)}${requis ? ' <span class="req">*</span>' : ''}</label>`;
    const valeur = versFormulaire(c, ligne?.[c.k], edition);
    let entree;
    if (c.t === 'textarea') entree = `<textarea id="f-${c.k}" name="${c.k}">${esc(valeur)}</textarea>`;
    else if (c.t === 'select' || c.t === 'ref') entree = `<select id="f-${c.k}" name="${c.k}"></select>`;
    else {
      const type = { datetime: 'datetime-local', money: 'number', number: 'number', password: 'password', email: 'email' }[c.t] || 'text';
      const extra = c.t === 'money' ? 'step="0.01" min="0"' : c.t === 'number' ? `step="1" ${c.min !== undefined ? `min="${c.min}"` : ''}` : '';
      entree = `<input id="f-${c.k}" name="${c.k}" type="${type}" value="${c.t === 'password' ? '' : esc(valeur)}" ${extra} ${c.t === 'password' ? 'autocomplete="new-password"' : ''}>`;
    }
    return `<div class="champ ${c.pleine || c.t === 'textarea' ? 'pleine' : ''}">${lib}${entree}${c.aide ? `<span class="aide">${esc(c.aide)}</span>` : ''}<div class="erreur-champ" data-erreur="${c.k}"></div></div>`;
  }).join('');

  ouvrirDialogue(`
    <form id="form-ressource" novalidate>
      <div class="dlg-entete"><h2>${edition ? 'Modifier' : accord(R, 'Nouveau', 'Nouvelle')} ${esc(R.singulier)}</h2><button type="button" class="dlg-fermer" data-fermer aria-label="Fermer">×</button></div>
      <div class="dlg-corps">
        <div class="bandeau erreur" id="erreur-form" hidden></div>
        <div class="grille-form">${champsHtml}</div>
      </div>
      <div class="dlg-pied"><button type="button" class="btn secondaire" data-fermer>Annuler</button><button type="submit" class="btn">${edition ? 'Enregistrer' : 'Créer'}</button></div>
    </form>`);

  const form = $('#form-ressource');

  // Remplit les listes (statiques ou dépendantes d'un autre champ, ex. motos du client choisi).
  const valeursCourantes = () => Object.fromEntries(R.champs.map((c) => [c.k, form.elements[c.k].value]));
  const majListes = () => {
    const v = valeursCourantes();
    R.champs.filter((c) => c.options).forEach((c) => remplirSelect(form.elements[c.k], c.options(v), v[c.k], c.sansVide));
  };
  // Valeurs initiales d'abord (pour que les listes dépendantes les connaissent), puis remplissage.
  R.champs.filter((c) => c.options).forEach((c) => {
    const v = versFormulaire(c, ligne?.[c.k], edition);
    form.elements[c.k].innerHTML = `<option value="${esc(v)}">${esc(v)}</option>`;
    form.elements[c.k].value = v;
  });
  majListes();
  form.addEventListener('change', (e) => { if (e.target.name === 'client_id' || e.target.name === 'moto_id') majListes(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.querySelectorAll('[data-erreur]').forEach((d) => { d.textContent = ''; });
    const bandeau = $('#erreur-form');
    bandeau.hidden = true;
    const bouton = $('button[type=submit]', form);
    bouton.disabled = true;
    try {
      const corps = lireFormulaire(form, R.champs);
      if (edition) await api('PUT', `${R.chemin}/${ligne.id}`, corps);
      else await api('POST', R.creerChemin || R.chemin, corps);
      fermerDialogue();
      toast(`${Majuscule(R.singulier)} ${edition ? 'modifié' : 'créé'}${R.f ? 'e' : ''} avec succès.`);
      apres();
    } catch (err) {
      if (err.status === 401) return;
      const champs = (err.details || []).filter((d) => d.champ);
      champs.forEach((d) => { const z = $(`[data-erreur="${d.champ}"]`, form); if (z) z.textContent = d.message; });
      if (!champs.length || champs.some((d) => !$(`[data-erreur="${d.champ}"]`, form))) {
        bandeau.innerHTML = `${esc(err.message)}${err.code ? ` <code>${esc(err.code)}</code>` : ''}`;
        bandeau.hidden = false;
      } else {
        bandeau.innerHTML = 'Certains champs sont invalides. <code>VALIDATION_ERROR</code>';
        bandeau.hidden = false;
      }
    } finally {
      bouton.disabled = false;
    }
  });
}

/* ---------- Suppression ---------- */

function confirmerSuppression(nom, ligne, apres) {
  const R = RESSOURCES[nom];
  ouvrirDialogue(`
    <div class="dlg-entete"><h2>Supprimer ${accord(R, 'ce', 'cette')} ${esc(R.singulier)} ?</h2><button type="button" class="dlg-fermer" data-fermer aria-label="Fermer">×</button></div>
    <div class="dlg-corps">
      <p><strong>${esc(R.lib(ligne))}</strong> sera supprimé${R.f ? 'e' : ''} définitivement.</p>
      <p class="muet">Si d'autres données en dépendent, l'API refusera la suppression et expliquera pourquoi (RB-13).</p>
      <div class="bandeau erreur" id="erreur-suppr" hidden></div>
    </div>
    <div class="dlg-pied"><button type="button" class="btn secondaire" data-fermer>Annuler</button><button type="button" class="btn danger" id="confirmer">Supprimer</button></div>`);
  $('#confirmer').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      await api('DELETE', `${R.chemin}/${ligne.id}`);
      fermerDialogue();
      toast(`${Majuscule(R.singulier)} supprimé${R.f ? 'e' : ''}.`);
      apres();
    } catch (err) {
      if (err.status === 401) return;
      const b = $('#erreur-suppr');
      b.innerHTML = `${esc(err.message)}${err.code ? ` <code>${esc(err.code)}</code>` : ''}`;
      b.hidden = false;
      e.target.disabled = false;
    }
  });
}

/* ---------- Démarrage ---------- */

window.addEventListener('hashchange', routeur);
if (etat.token && etat.user) demarrer();
else afficherConnexion();
