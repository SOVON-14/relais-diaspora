/* Client API Relais Diaspora — vanilla JS, partage avec le front React (cle 'token'). */
(function () {
  var PORTS_DEV = ['5173', '4173'];
  var API_URL = PORTS_DEV.indexOf(location.port) !== -1
    ? 'http://localhost:8080/api/v1'
    : '/api/v1';

  function token() { return localStorage.getItem('token'); }
  function user() {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); }
    catch (e) { return null; }
  }
  function setSession(donnees) {
    localStorage.setItem('token', donnees.token);
    localStorage.setItem('user', JSON.stringify(donnees.user));
  }
  function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async function appel(chemin, options) {
    options = options || {};
    var headers = { Accept: 'application/json' };
    if (options.corps !== undefined) headers['Content-Type'] = 'application/json';
    var t = token();
    if (t) headers.Authorization = 'Bearer ' + t;

    var reponse = await fetch(API_URL + chemin, {
      method: options.method || 'GET',
      headers: headers,
      body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined,
    });

    if (reponse.status === 401 && !options.sansRedirect) {
      clearSession();
      location.href = 'login.html';
      throw new Error('Session expiree');
    }

    var donnees = null;
    try { donnees = await reponse.json(); } catch (e) { /* pas de JSON */ }
    if (!reponse.ok) {
      var err = new Error((donnees && donnees.message) || 'Erreur ' + reponse.status);
      err.statut = reponse.status;
      err.details = donnees;
      throw err;
    }
    return donnees;
  }

  var get = function (c) { return appel(c); };
  var post = function (c, corps) { return appel(c, { method: 'POST', corps: corps }); };

  function exigeAuth() {
    if (!token()) { location.href = 'login.html'; return false; }
    return true;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtMontant(v) {
    return (v == null ? '—' : Number(v).toLocaleString('fr-FR')) + ' FCFA';
  }

  function tempsRelatif(iso) {
    if (!iso) return '';
    var diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "a l'instant";
    if (diff < 3600) return 'il y a ' + Math.floor(diff / 60) + ' min';
    if (diff < 86400) return 'il y a ' + Math.floor(diff / 3600) + ' h';
    return 'il y a ' + Math.floor(diff / 86400) + ' j';
  }

  var TYPES = {
    course:       { label: 'Course',       badge: 'badge-course',       icon: '🛒' },
    service:      { label: 'Service',      badge: 'badge-service',      icon: '🧹' },
    maison:       { label: 'Maison vide',  badge: 'badge-maison',       icon: '🏡' },
    construction: { label: 'Construction', badge: 'badge-construction', icon: '🏗' },
  };
  var STATUTS = {
    brouillon:          { label: 'Brouillon',          badge: 'badge-muted' },
    publiee:            { label: 'En attente',         badge: 'badge-warning' },
    attribuee:          { label: 'Attribuée',          badge: 'badge-success' },
    en_cours:           { label: 'En cours',           badge: 'badge-info' },
    livree:             { label: 'Livrée',             badge: 'badge-info' },
    confirmee:          { label: 'Confirmée',          badge: 'badge-success' },
    annulee:            { label: 'Annulée',            badge: 'badge-danger' },
    litige:             { label: 'Litige',             badge: 'badge-danger' },
  };
  var PAY_STATUTS = {
    initie:                 { label: 'Initié',                 badge: 'badge-muted' },
    sequestre:              { label: 'Séquestre — fonds bloqués', badge: 'badge-warning' },
    attente_confirmation:   { label: 'En attente de confirmation', badge: 'badge-info' },
    verse:                  { label: 'Versé',                  badge: 'badge-success' },
    cloture:                { label: 'Clôturé',                badge: 'badge-success' },
    litige:                 { label: 'Litige',                 badge: 'badge-danger' },
    rembourse:              { label: 'Remboursé',              badge: 'badge-muted' },
  };

  function badgeType(type) {
    var t = TYPES[type] || { label: type, badge: 'badge-muted', icon: '•' };
    return '<span class="badge ' + t.badge + '">' + esc(t.label) + '</span>';
  }
  function badgeStatut(statut) {
    var s = STATUTS[statut] || { label: statut, badge: 'badge-muted' };
    return '<span class="badge ' + s.badge + '">' + esc(s.label) + '</span>';
  }
  function badgePaiement(statut) {
    var s = PAY_STATUTS[statut] || { label: statut, badge: 'badge-muted' };
    return '<span class="badge ' + s.badge + '">' + esc(s.label) + '</span>';
  }
  function initial(nom) {
    nom = nom || '?';
    return esc(nom.trim().charAt(0).toUpperCase());
  }

  function erreur(form, err) {
    var el = form.querySelector('.rd-erreur');
    if (!el) {
      el = document.createElement('p');
      el.className = 'notice danger rd-erreur';
      el.setAttribute('role', 'alert');
      form.appendChild(el);
    }
    el.textContent = err.message || 'Une erreur est survenue.';
    el.style.display = '';
  }

  window.RD = {
    API_URL: API_URL, token: token, user: user, setSession: setSession,
    clearSession: clearSession, get: get, post: post,
    exigeAuth: exigeAuth, esc: esc, fmtMontant: fmtMontant,
    tempsRelatif: tempsRelatif, TYPES: TYPES, STATUTS: STATUTS,
    badgeType: badgeType, badgeStatut: badgeStatut,
    badgePaiement: badgePaiement, initial: initial, erreur: erreur,
  };
})();
