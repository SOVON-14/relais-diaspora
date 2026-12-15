/* Relais Diaspora — branchement des maquettes sur l'API (/api/v1).
   Dispatch par data-page. Donnees reelles via window.RD (assets/api.js). */
(function () {
  var RD = window.RD;
  if (!RD) return;
  var page = document.body.dataset.page || '';
  var q = new URLSearchParams(location.search);

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function notice(msg, type) {
    var n = document.createElement('div');
    n.className = 'notice ' + (type || 'info');
    n.innerHTML = msg;
    return n;
  }
  function loading(parent) {
    parent.innerHTML = '<div class="card" style="text-align:center;color:var(--text-muted)">Chargement…</div>';
  }
  function fail(parent, err) {
    parent.innerHTML = '';
    parent.appendChild(notice('⚠ ' + RD.esc(err.message || 'Impossible de charger les données.'), 'danger'));
  }

  /* ---------- helpers métier ---------- */
  function roleUser() { var u = RD.user(); return u ? u.role : ''; }
  function estAdmin() { return ['responsable', 'admin'].indexOf(roleUser()) !== -1; }

  function carteDemande(r, opts) {
    opts = opts || {};
    var badge = RD.badgeStatut(r.statut);
    if (opts.badgeExtra) badge = opts.badgeExtra + ' ' + badge;
    return '<a class="card request-card" href="request-detail.html?id=' + r.id + '" style="text-decoration:none;color:inherit;padding:12px">' +
      '<div class="meta">' + RD.badgeType(r.type) + badge + '</div>' +
      '<h3>' + RD.esc(r.titre) + '</h3>' +
      '<p class="desc">' + RD.esc((r.description || '').slice(0, 140)) + '</p>' +
      '<div class="foot"><span class="price">' + (r.budget_plafond ? '≤ ' + RD.fmtMontant(r.budget_plafond) : 'Prix à convenir') + '</span>' +
      '<span style="font-size:12px;color:var(--text-muted)">' + RD.tempsRelatif(r.created_at) + '</span></div></a>';
  }

  /* ---------- AUTH ---------- */
  function pageLogin() {
    var form = $('form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Connexion…';
      try {
        var d = await RD.post('/auth/login', {
          email: $('#email').value.trim(),
          password: $('#pwd').value,
        });
        RD.setSession(d);
        location.href = 'home.html';
      } catch (err) {
        RD.erreur(form, err);
        btn.disabled = false; btn.textContent = 'Se connecter';
      }
    });
  }

  function pageRegister() {
    var form = $('form');
    var role = 'client';
    var cartes = $$('.type-card', form);
    cartes.forEach(function (c) {
      c.addEventListener('click', function () {
        cartes.forEach(function (x) { x.setAttribute('aria-checked', 'false'); x.style.borderColor = ''; x.style.boxShadow = ''; });
        c.setAttribute('aria-checked', 'true');
        c.style.borderColor = 'var(--secondary)';
        c.style.boxShadow = 'var(--focus)';
        role = c.textContent.indexOf('Intervenant') !== -1 ? 'intervenant' : 'client';
      });
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var p1 = $('#pwd').value, p2 = $('#pwd2').value;
      if (p1 !== p2) { RD.erreur(form, new Error('Les mots de passe ne correspondent pas.')); return; }
      var btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Création…';
      try {
        var d = await RD.post('/auth/register', {
          pseudonyme: $('#pseudo').value.trim(),
          email: $('#email').value.trim(),
          password: p1,
          role: role,
          consentement: true,
          langue: 'fr',
        });
        RD.setSession(d);
        location.href = role === 'intervenant' ? 'otp.html' : 'home.html';
      } catch (err) {
        RD.erreur(form, err);
        btn.disabled = false; btn.textContent = 'Continuer';
      }
    });
  }

  function pageOtp() {
    var u = RD.user();
    if (!u) { location.href = 'register.html'; return; }
    // Email masque : aku***@exemple.com
    var email = u.email || '';
    var masque = email.replace(/^(.{2}).*(@.*)$/, '$1***$2');
    var p = $('.main p');
    if (p) p.innerHTML = 'Un code à 6 chiffres a été envoyé à <strong>' + RD.esc(masque) + '</strong>. Il expire dans 10 minutes.';

    var inputs = $$('.otp-inputs input');
    inputs.forEach(function (inp, i) {
      inp.addEventListener('input', function () {
        inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
        if (inp.value && i < inputs.length - 1) inputs[i + 1].focus();
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !inp.value && i > 0) inputs[i - 1].focus();
      });
      inp.addEventListener('paste', function (e) {
        e.preventDefault();
        var txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
        txt.split('').forEach(function (ch, j) { if (inputs[j]) inputs[j].value = ch; });
        if (inputs[txt.length - 1]) inputs[txt.length - 1].focus();
      });
    });

    var form = $('form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var code = inputs.map(function (i) { return i.value; }).join('');
      if (code.length !== 6) { RD.erreur(form, new Error('Entrez les 6 chiffres du code.')); return; }
      var btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Vérification…';
      try {
        await RD.post('/auth/otp/verify', { code: code, objet: 'inscription' });
        location.href = 'home.html';
      } catch (err) {
        RD.erreur(form, err);
        btn.disabled = false; btn.textContent = 'Vérifier';
      }
    });

    // Pas d'endpoint resend : compte a rebours cosmetique (code dans les logs API).
    var resend = $('button.btn-ghost', form);
    if (resend) {
      var reste = 60;
      resend.disabled = true;
      var timer = setInterval(function () {
        reste--;
        if (reste <= 0) {
          clearInterval(timer);
          resend.disabled = false;
          resend.textContent = 'Renvoyer le code';
        } else {
          resend.textContent = 'Renvoyer le code (' + reste + ' s)';
        }
      }, 1000);
      resend.addEventListener('click', function () {
        resend.disabled = true; reste = 60;
        RD.erreur(form, new Error('Le code est journalisé côté serveur (mode démo). Voir les logs de l’API.'));
      });
    }
  }

  /* ---------- NAV / STATIC ---------- */
  function pageIndex() {
    // Catalogue des maquettes : lien contextuel vers l'app reelle.
    var main = $('.main');
    if (main && RD.token()) {
      main.insertBefore(el('<div class="notice info" style="margin-bottom:12px">Connecté — <a href="home.html"><strong>Ouvrir l’application</strong></a></div>'), main.firstChild);
    } else if (main) {
      main.insertBefore(el('<div class="notice info" style="margin-bottom:12px"><a href="login.html"><strong>Se connecter</strong></a> pour utiliser l’application.</div>'), main.firstChild);
    }
  }

  function pageInstall() {
    var btn = $('button.btn-primary');
    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
    if (btn) btn.addEventListener('click', function () {
      if (deferred) { deferred.prompt(); deferred = null; btn.textContent = 'Installation lancée'; }
      else { btn.textContent = 'Utilisez le menu du navigateur (⋮ → Installer)'; }
    });
  }

  function pageOffline() {
    var btn = $('button.btn-primary');
    if (btn) btn.addEventListener('click', function () { location.reload(); });
  }

  /* ---------- HOME ---------- */
  function pageHome() {
    if (!RD.exigeAuth()) return;
    var u = RD.user() || {};
    var hero = $('.hero h2');
    if (hero) hero.textContent = 'Bonjour ' + (u.pseudonyme || 'vous') + ' 👋';
    var heroP = $('.hero p');

    // Cible : la carte "Mes demandes" (h2 dedie) ; on remplit le parent du 1er request-card
    var zone = null;
    $$('.card').forEach(function (c) {
      var h = c.querySelector('h2');
      if (!zone && h && /Mes demandes/i.test(h.textContent)) zone = c;
    });
    if (zone) {
      var premiere = zone.querySelector('.request-card');
      var liste = premiere ? premiere.parentNode : zone;
      loading(liste);
      RD.get('/requests?per_page=50').then(function (d) {
        var items = (d.data || []).filter(function (r) { return r.statut !== 'brouillon'; });
        liste.innerHTML = items.length
          ? items.map(carteDemande).join('')
          : '<p style="color:var(--text-muted);font-size:13px">Aucune demande pour le moment — publiez la première !</p>';
        if (heroP) {
          var actives = items.filter(function (r) { return ['publiee', 'attribuee', 'en_cours'].indexOf(r.statut) !== -1; }).length;
          heroP.textContent = actives + ' demande' + (actives > 1 ? 's' : '') + ' active' + (actives > 1 ? 's' : '') + (u.role === 'intervenant' ? ' · offres à faire' : '');
        }
      }).catch(function (err) { fail(liste, err); });
    }

    // "Explorer les offres" : la section-title est suivie d'une carte statique
    // → on la remplace par un conteneur dynamique
    var titres = $$('.section-title');
    var section = null;
    titres.forEach(function (t) { if (/Explorer/i.test(t.textContent)) section = t; });
    if (section && section.nextElementSibling && section.nextElementSibling.classList.contains('request-card')) {
      var corps = document.createElement('div');
      corps.className = 'rd-explore';
      section.nextElementSibling.replaceWith(corps);
      corps.appendChild(notice('Chargement des demandes…', 'info'));
      RD.get('/requests?statut=publiee&per_page=10').then(function (d) {
        var items = (d.data || []).filter(function (r) { return r.client_id !== u.id && r.statut === 'publiee'; });
        corps.innerHTML = items.length
          ? items.map(carteDemande).join('')
          : '<div class="card" style="color:var(--text-muted);font-size:13px">Aucune demande publiée pour le moment.</div>';
      }).catch(function (err) { fail(corps, err); });
    }
  }

  /* ---------- NEW REQUEST ---------- */
  var TYPE_MAP = { '🛒': 'course', '🧹': 'service', '🏡': 'maison', '🏗': 'construction' };
  var CAT_MAP = { 'Ménage': 'menage', 'Bricolage': 'bricolage', 'Informatique': 'informatique', 'Autre': 'autre' };

  function pageNewRequest() {
    if (!RD.exigeAuth()) return;
    var type = 'service';
    var form = $('form');
    var grid = $('.type-grid', document);
    $$('.type-card', grid).forEach(function (c) {
      c.addEventListener('click', function () {
        $$('.type-card', grid).forEach(function (x) { x.setAttribute('aria-checked', 'false'); x.style.borderColor = ''; x.style.boxShadow = ''; });
        c.setAttribute('aria-checked', 'true');
        c.style.borderColor = 'var(--secondary)';
        c.style.boxShadow = 'var(--focus)';
        var icon = c.querySelector('.t-icon');
        type = TYPE_MAP[(icon ? icon.textContent : '').trim()] || 'service';
        rendreDetailsType();
      });
    });

    var zoneDetails = document.createElement('div');
    zoneDetails.id = 'rd-details';
    var btnPub = $('button[type=submit]', form);
    btnPub.parentNode.insertBefore(zoneDetails, btnPub.parentNode.firstChild);

    function rendreDetailsType() {
      zoneDetails.innerHTML = '';
      if (type === 'service') return; // categorie + rdv deja dans le formulaire
      var html = '';
      if (type === 'course') {
        html = '<div class="field"><label class="required">Article principal</label>' +
          '<input id="rd-art-nom" placeholder="ex. Riz 25 kg" required>' +
          '<input id="rd-art-qte" type="number" min="1" placeholder="Quantité" required style="margin-top:8px"></div>' +
          '<div class="field"><label>Date souhaitée</label><input id="rd-date" type="date"></div>';
      } else if (type === 'maison') {
        html = '<div class="grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
          '<div class="field"><label class="required">Début de période</label><input id="rd-debut" type="date" required></div>' +
          '<div class="field"><label class="required">Fin de période</label><input id="rd-fin" type="date" required></div></div>' +
          '<div class="field"><label>Fréquence de visite</label><input id="rd-freq" placeholder="ex. 1x/semaine"></div>' +
          '<div class="field"><label>Adresse d\'intervention</label><input id="rd-adr" placeholder="Précise — visible après acceptation"></div>';
      } else if (type === 'construction') {
        html = '<div class="field"><label class="required">Chantier concerné</label><input id="rd-chantier" placeholder="ex. Mur salon — façade Est" required></div>' +
          '<label class="check" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="rd-devis"> <span>Devis requis avant intervention</span></label>';
      }
      zoneDetails.innerHTML = html;
    }

    function details() {
      if (type === 'course') {
        var nom = $('#rd-art-nom', zoneDetails), qte = $('#rd-art-qte', zoneDetails);
        if (!nom || !nom.value.trim() || !qte || !qte.value) throw new Error('Précisez au moins un article (nom + quantité).');
        var d = { articles: [{ nom: nom.value.trim(), quantite: parseInt(qte.value, 10) }] };
        var dt = $('#rd-date', zoneDetails);
        if (dt && dt.value) d.date_souhaitee = dt.value;
        return d;
      }
      if (type === 'maison') {
        var debut = $('#rd-debut', zoneDetails), fin = $('#rd-fin', zoneDetails);
        if (!debut || !debut.value || !fin || !fin.value) throw new Error('Dates de période requises.');
        var d2 = { periode_debut: debut.value, periode_fin: fin.value };
        var freq = $('#rd-freq', zoneDetails), adr = $('#rd-adr', zoneDetails);
        if (freq && freq.value) d2.frequence_visite = freq.value;
        if (adr && adr.value) d2.adresse = adr.value;
        return d2;
      }
      if (type === 'construction') {
        var ch = $('#rd-chantier', zoneDetails);
        if (!ch || !ch.value.trim()) throw new Error('Précisez le chantier.');
        var devis = $('#rd-devis', zoneDetails);
        return { chantier: ch.value.trim(), devis_requis: devis ? devis.checked : false };
      }
      // service
      var d3 = {};
      var cat = $('#cat');
      if (cat) d3.categorie = CAT_MAP[cat.value] || 'autre';
      var rdv = $('#rdv');
      if (rdv && rdv.value) d3.rendez_vous_le = rdv.value;
      return d3;
    }

    async function envoyer(brouillon) {
      var corps = {
        type: type,
        titre: $('#titre').value.trim(),
        description: $('#desc').value.trim(),
        lieu: $('#lieu').value.trim(),
        delai_souhaite: $('#delai').value.trim() || null,
        details: details(),
      };
      var budget = $('#budget').value;
      if (budget) corps.budget_plafond = parseInt(budget, 10);
      if (brouillon) corps.brouillon = true; else corps.publier = true;
      return RD.post('/requests', corps);
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      btnPub.disabled = true;
      try {
        var d = await envoyer(false);
        location.href = 'request-detail.html?id=' + (d.id || (d.request && d.request.id));
      } catch (err) { RD.erreur(form, err); btnPub.disabled = false; }
    });

    var btnDraft = $('button.btn-outline', form);
    if (btnDraft) btnDraft.addEventListener('click', async function () {
      btnDraft.disabled = true;
      try {
        var d = await envoyer(true);
        location.href = 'home.html';
      } catch (err) { RD.erreur(form, err); btnDraft.disabled = false; }
    });
  }

  /* ---------- REQUEST DETAIL ---------- */
  function pageRequestDetail() {
    if (!RD.exigeAuth()) return;
    var id = q.get('id');
    var main = $('.main');
    if (!id) { main.innerHTML = ''; main.appendChild(notice('Demande introuvable.', 'danger')); return; }
    loading(main);
    RD.get('/requests/' + id).then(function (d) {
      var r = d.request || {};
      main.innerHTML = '';
      main.appendChild(el(
        '<div class="card">' +
        '<div class="meta" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
        RD.badgeType(r.type) + RD.badgeStatut(r.statut) +
        '<span style="font-size:12px;color:var(--text-muted)">' + RD.tempsRelatif(r.created_at) + '</span></div>' +
        '<h1 style="margin:0 0 6px;font-size:19px">' + RD.esc(r.titre) + '</h1>' +
        '<p style="margin:0 0 12px;color:var(--text-muted)">' + RD.esc(r.description || '') + '</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:16px;font-size:13.5px;color:var(--text-muted)">' +
        (r.lieu ? '<span>📍 ' + RD.esc(r.lieu) + '</span>' : '') +
        (r.budget_plafond ? '<span>💰 Budget ≤ ' + RD.fmtMontant(r.budget_plafond) + '</span>' : '') +
        (r.delai_souhaite ? '<span>🗓 ' + RD.esc(r.delai_souhaite) + '</span>' : '') +
        '</div></div>'
      ));
      var u = RD.user() || {};

      // Bloc offres
      var zone = document.createElement('div');
      zone.innerHTML = '<h2 style="margin:16px 0 8px;font-size:16px">Offres reçues</h2>';
      var liste = document.createElement('div');
      liste.style.display = 'flex'; liste.style.flexDirection = 'column'; liste.style.gap = '12px';
      zone.appendChild(liste);
      main.appendChild(zone);
      main.appendChild(notice('🔒 Les contacts des intervenants ne sont jamais affichés. Toute tentative d’échange de numéro ou d’e-mail dans le chat est bloquée automatiquement et signalée au responsable.'));

      var offres = d.offers || [];
      if (!offres.length) {
        liste.innerHTML = '<div class="card" style="color:var(--text-muted);font-size:14px">Aucune offre pour le moment.</div>';
      } else {
        offres.forEach(function (o) {
          var carte = el(
            '<div class="card offer-card" data-offer="' + o.id + '">' +
            '<div class="offer-head"><span class="avatar" aria-hidden="true">' + RD.initial(o.intervenant && o.intervenant.pseudonyme) + '</span>' +
            '<div><div style="font-weight:600">' + RD.esc(o.intervenant ? o.intervenant.pseudonyme : 'Intervenant') + '</div>' +
            '<div style="font-size:12px;color:var(--text-muted)">Intervenant</div></div>' +
            '<span class="badge ' + (o.statut === 'acceptee' ? 'badge-success' : 'badge-muted') + '" style="margin-left:auto">' + RD.esc(o.statut) + '</span></div>' +
            '<div class="offer-body"><span class="price">' + RD.fmtMontant(o.prix) + '</span>' +
            (o.delai ? '<span style="font-size:13px;color:var(--text-muted)">délai : ' + RD.esc(o.delai) + '</span>' : '') + '</div>' +
            (o.message ? '<div class="offer-msg">« ' + RD.esc(o.message) + ' »</div>' : '') +
            '<div style="display:flex;gap:10px"></div></div>'
          );
          var actions = carte.querySelector('.offer-card > div:last-child');
          var estClient = r.client_id === u.id;
          if (estClient && o.statut === 'proposee') {
            var bAccepter = el('<button class="btn btn-primary" type="button" style="flex:2">Accepter cette offre</button>');
            bAccepter.addEventListener('click', async function () {
              bAccepter.disabled = true;
              try {
                var res = await RD.post('/offers/' + o.id + '/accept', {});
                location.href = 'mission.html?id=' + (res.mission && res.mission.id);
              } catch (err) { RD.erreur(carte, err); bAccepter.disabled = false; }
            });
            var bRefuser = el('<button class="btn btn-outline" type="button" style="flex:1">Refuser</button>');
            bRefuser.addEventListener('click', async function () {
              bRefuser.disabled = true;
              try { await RD.post('/offers/' + o.id + '/withdraw', {}); location.reload(); }
              catch (err) { RD.erreur(carte, err); bRefuser.disabled = false; }
            });
            actions.appendChild(bRefuser); actions.appendChild(bAccepter);
          } else if (!estClient && o.statut === 'proposee' && r.statut === 'publiee' && u.role === 'intervenant' && u.statut === 'valide') {
            var bRetirer = el('<button class="btn btn-outline" type="button" style="flex:1">Retirer mon offre</button>');
            bRetirer.addEventListener('click', async function () {
              try { await RD.post('/offers/' + o.id + '/withdraw', {}); location.reload(); }
              catch (err) { RD.erreur(carte, err); }
            });
            actions.appendChild(bRetirer);
          }
          liste.appendChild(carte);
        });
      }

      // Formulaire d'offre pour l'intervenant
      if (u.role === 'intervenant' && u.statut === 'valide' && r.statut === 'publiee' && r.client_id !== u.id) {
        var f = el(
          '<form class="card" style="display:flex;flex-direction:column;gap:12px;margin-top:12px">' +
          '<h3 style="margin:0;font-size:15px">Faire une offre</h3>' +
          '<div class="grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
          '<div class="field"><label class="required">Prix (FCFA)</label><input id="of-prix" type="number" min="1" required></div>' +
          '<div class="field"><label class="required">Délai</label><input id="of-delai" required placeholder="ex. 1 journée"></div></div>' +
          '<div class="field"><label>Message</label><textarea id="of-msg" placeholder="Présentez-vous…"></textarea></div>' +
          '<button class="btn btn-primary" type="submit">Envoyer l\'offre</button></form>'
        );
        f.addEventListener('submit', async function (e) {
          e.preventDefault();
          var btn = $('button[type=submit]', f); btn.disabled = true;
          try {
            await RD.post('/requests/' + id + '/offers', {
              prix: parseInt($('#of-prix', f).value, 10),
              delai: $('#of-delai', f).value.trim(),
              message: $('#of-msg', f).value.trim() || null,
            });
            location.reload();
          } catch (err) { RD.erreur(f, err); btn.disabled = false; }
        });
        main.appendChild(f);
      } else if (u.role === 'intervenant' && u.statut === 'en_attente') {
        main.appendChild(notice('⚠ Votre compte intervenant est en attente de validation — vous ne pouvez pas encore proposer d’offres.', 'info'));
      }
    }).catch(function (err) { fail(main, err); });
  }

  /* ---------- MISSIONS ---------- */
  function pageMissions() {
    if (!RD.exigeAuth()) return;
    var main = $('.main');
    loading(main);
    RD.get('/missions?per_page=50').then(function (d) {
      main.innerHTML = '';
      var items = d.data || [];
      if (!items.length) {
        main.appendChild(notice('Aucune mission pour le moment.', 'info'));
        return;
      }
      // Mission active en tête
      var active = items.find(function (m) { return ['en_cours', 'livree', 'litige'].indexOf(m.statut) !== -1; }) || items[0];
      var u = RD.user() || {};
      var autre = active.intervenant_id === u.id ? active.client : active.intervenant;
      var carteActive = el(
        '<div class="card"><h2 style="margin:0 0 4px;font-size:15px">' + RD.esc((active.request && active.request.titre) || 'Mission') + '</h2>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px">' + RD.badgeStatut(active.statut) +
        '<span style="font-size:12.5px;color:var(--text-muted)">avec ' + RD.esc(autre ? autre.pseudonyme : '—') + '</span></div>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
        '<a class="btn btn-outline btn-sm" href="chat.html?mission=' + active.id + '" style="flex:1;text-decoration:none">💬 Discuter</a>' +
        '<a class="btn btn-outline btn-sm" href="call.html?mission=' + active.id + '" style="flex:1;text-decoration:none">📞 Appeler</a>' +
        '<a class="btn btn-primary btn-sm" href="mission.html?id=' + active.id + '" style="flex:1;text-decoration:none">Suivi</a></div></div>'
      );
      main.appendChild(carteActive);

      var titre = el('<div class="section-title">Toutes mes missions</div>');
      main.appendChild(titre);
      var carte = el('<div class="card"></div>');
      items.forEach(function (m) {
        var autre2 = m.intervenant_id === u.id ? m.client : m.intervenant;
        carte.appendChild(el(
          '<a class="list-row" href="mission.html?id=' + m.id + '" style="padding:14px 0;text-decoration:none;color:inherit">' +
          '<span class="avatar" aria-hidden="true">' + RD.initial(autre2 ? autre2.pseudonyme : '?') + '</span>' +
          '<div class="grow"><div class="t">' + RD.esc((m.request && m.request.titre) || 'Mission') + ' ' + RD.badgeStatut(m.statut) + '</div>' +
          '<div class="s">' + RD.esc(autre2 ? autre2.pseudonyme : '') + ' · ' + RD.tempsRelatif(m.created_at) + '</div></div>' +
          '<span class="chev">›</span></a>'
        ));
      });
      main.appendChild(carte);
    }).catch(function (err) { fail(main, err); });
  }

  /* ---------- MISSION DETAIL ---------- */
  function pageMission() {
    if (!RD.exigeAuth()) return;
    var id = q.get('id');
    var main = $('.main');
    if (!id) { main.innerHTML = ''; main.appendChild(notice('Mission introuvable.', 'danger')); return; }
    loading(main);
    RD.get('/missions/' + id).then(function (d) {
      var m = d.mission || {};
      var u = RD.user() || {};
      var autre = m.intervenant_id === u.id ? m.client : m.intervenant;
      var steps = d.steps || [];
      var payment = d.payment;
      var review = d.review;

      document.title = 'Suivi mission — Relais Diaspora';
      main.innerHTML = '';
      main.appendChild(el(
        '<div class="card"><div style="display:flex;align-items:center;gap:12px">' +
        '<span class="avatar avatar-lg" aria-hidden="true">' + RD.initial(autre ? autre.pseudonyme : '?') + '</span>' +
        '<div><div style="font-weight:600">' + RD.esc(autre ? autre.pseudonyme : '—') + '</div>' +
        '<div style="font-size:13px;color:var(--text-muted)">' + (m.intervenant_id === u.id ? 'Client' : 'Intervenant') + '</div></div>' +
        '<span style="margin-left:auto">' + RD.badgeStatut(m.statut) + '</span></div>' +
        '<div style="margin-top:14px"><div class="progress-label"><span>Étapes</span><span>' + steps.length + ' enregistrée' + (steps.length > 1 ? 's' : '') + '</span></div>' +
        '<div class="progress"><div style="width:' + (m.statut === 'confirmee' ? '100' : m.statut === 'en_cours' ? '55' : '15') + '%"></div></div></div></div>'
      ));

      var titre = el('<h2 style="margin:16px 0 8px;font-size:15px">Frise des événements</h2>');
      main.appendChild(titre);
      var carte = el('<div class="card"><ol class="timeline"></ol></div>');
      var ol = carte.querySelector('ol');
      steps.forEach(function (s) {
        ol.appendChild(el(
          '<li class="done"><span class="dot" aria-hidden="true"></span>' +
          '<div class="t-title">' + RD.esc(s.type || 'Étape') + '</div>' +
          '<div class="t-sub">' + RD.esc(s.commentaire || '') + (s.chemin_photo ? ' 📷' : '') + '</div>' +
          '<div class="t-date">' + RD.tempsRelatif(s.created_at) + '</div></li>'
        ));
      });
      if (!steps.length) ol.innerHTML = '<li><div class="t-sub" style="color:var(--text-muted)">Aucune étape enregistrée pour l’instant.</div></li>';
      main.appendChild(carte);

      if (payment) {
        main.appendChild(el(
          '<div class="card"><h3 style="margin:0 0 8px;font-size:15px">Paiement</h3>' +
          '<div class="pay-row"><span class="k">Montant</span><span>' + RD.fmtMontant(payment.montant) + '</span></div>' +
          '<div class="pay-row"><span class="k">Statut</span>' + RD.badgePaiement(payment.statut) + '</div>' +
          '<div style="margin-top:10px"><a class="btn btn-outline btn-sm" href="payment.html?mission=' + m.id + '" style="text-decoration:none">Suivre le paiement</a></div></div>'
        ));
      }

      if (review) {
        main.appendChild(el(
          '<div class="card"><h3 style="margin:0 0 8px;font-size:15px">Avis déposé</h3>' +
          '<p style="margin:0">' + '★'.repeat(review.note || 0) + ' — ' + RD.esc(review.commentaire || '') + '</p></div>'
        ));
      }

      main.appendChild(el(
        '<div style="display:flex;gap:10px;margin-top:12px">' +
        '<a class="btn btn-outline" href="chat.html?mission=' + m.id + '" style="flex:1;text-decoration:none">💬 Chat</a>' +
        '<a class="btn btn-outline" href="call.html?mission=' + m.id + '" style="flex:1;text-decoration:none">📞 Appel</a></div>'
      ));

      // Intervenant : ajout d'etape + remise
      if (m.intervenant_id === u.id && ['en_cours', 'livree'].indexOf(m.statut) !== -1) {
        var fStep = el(
          '<form class="card" style="display:flex;flex-direction:column;gap:10px;margin-top:12px">' +
          '<h3 style="margin:0;font-size:15px">Ajouter une étape</h3>' +
          '<div class="field"><label>Type</label><select id="st-type"><option value="depart">Départ</option><option value="etape" selected>Étape</option><option value="preuve">Preuve</option><option value="compte_rendu">Compte rendu</option><option value="litige">Litige</option></select></div>' +
          '<div class="field"><label>Commentaire</label><input id="st-com" placeholder="ex. Début du ménage — salon fait"></div>' +
          '<button class="btn btn-primary" type="submit">Enregistrer</button></form>'
        );
        fStep.addEventListener('submit', async function (e) {
          e.preventDefault();
          var btn = $('button[type=submit]', fStep); btn.disabled = true;
          try {
            // position = derniere + 1 (requis par l'API)
            var pos = steps.reduce(function (mx, s) { return Math.max(mx, s.position || 0); }, -1) + 1;
            await RD.post('/missions/' + m.id + '/steps', {
              type: $('#st-type', fStep).value,
              commentaire: $('#st-com', fStep).value.trim() || null,
              position: pos,
            });
            location.reload();
          } catch (err) { RD.erreur(fStep, err); btn.disabled = false; }
        });
        main.appendChild(fStep);
      }

      // Client : confirmer la remise si mission livree
      if (m.client_id === u.id && m.statut === 'livree') {
        main.appendChild(el(
          '<div class="card" style="margin-top:12px"><h3 style="margin:0 0 8px;font-size:15px">Mission livrée</h3>' +
          '<p style="font-size:13.5px;color:var(--text-muted);margin:0 0 10px">L’intervenant a déclaré la remise. Vérifiez le travail puis saisissez le code de remise reçu.</p>' +
          '<a class="btn btn-primary" href="payment-confirm.html?mission=' + m.id + '" style="text-decoration:none;display:block;text-align:center">Saisir le code de remise</a></div>'
        ));
      }
    }).catch(function (err) { fail(main, err); });
  }

  /* ---------- CHAT ---------- */
  function pageChatList() {
    if (!RD.exigeAuth()) return;
    var main = $('.main');
    loading(main);
    RD.get('/missions?per_page=50').then(function (d) {
      main.innerHTML = '';
      var items = d.data || [];
      if (!items.length) { main.appendChild(notice('Aucune conversation — les chats s’ouvrent une fois la mission acceptée.', 'info')); return; }
      var carte = el('<div class="card"></div>');
      items.forEach(function (m) {
        var autre = (RD.user() || {}).id === m.intervenant_id ? m.client : m.intervenant;
        carte.appendChild(el(
          '<a class="list-row" href="chat.html?mission=' + m.id + '" style="padding:14px 0;text-decoration:none;color:inherit">' +
          '<span class="avatar" aria-hidden="true">' + RD.initial(autre ? autre.pseudonyme : '?') + '</span>' +
          '<div class="grow"><div class="t">' + RD.esc(autre ? autre.pseudonyme : 'Conversation') + ' <span class="badge badge-muted" style="font-size:10px">' + RD.esc(m.statut) + '</span></div>' +
          '<div class="s">' + RD.esc((m.request && m.request.titre) || '') + '</div></div>' +
          '<span class="chev">›</span></a>'
        ));
      });
      main.appendChild(carte);
    }).catch(function (err) { fail(main, err); });
  }

  function pageChat() {
    if (!RD.exigeAuth()) return;
    var mid = q.get('mission');
    var zone = $('.chat');
    var form = $('.chat-input');
    var u = RD.user() || {};
    if (!mid || !zone || !form) return;

    var autreNom = '';
    function charger() {
      return RD.get('/missions/' + mid + '/messages?per_page=50').then(function (d) {
        var msgs = d.data || [];
        zone.innerHTML = '';
        msgs.forEach(function (msg) {
          var moi = msg.auteur_id === u.id;
          var b = el('<div class="bubble ' + (moi ? 'me' : 'them') + (msg.flag_contact ? ' masked' : '') + '">' +
            (msg.flag_contact
              ? '<span aria-hidden="true">*** *** ***</span><span class="mask-note">⚠ Coordonnée masquée — partage de contact interdit</span>'
              : RD.esc(msg.contenu_affiche || msg.contenu)) +
            '<span class="time">' + new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</span></div>');
          zone.appendChild(b);
          if (!moi && !autreNom && msg.auteur) autreNom = msg.auteur.pseudonyme || '';
        });
        zone.scrollTop = zone.scrollHeight;
      });
    }

    // Nom du correspondant via la mission
    RD.get('/missions/' + mid).then(function (d) {
      var m = d.mission || {};
      var autre = m.intervenant_id === u.id ? m.client : m.intervenant;
      if (autre) {
        autreNom = autre.pseudonyme;
        var h1 = document.querySelector('.topbar h1');
        if (h1) h1.textContent = autreNom + ' — ' + ((m.request && m.request.titre) || 'Mission');
      }
    }).catch(function () {});

    charger().catch(function (err) {
      zone.innerHTML = '';
      zone.appendChild(notice('⚠ ' + RD.esc(err.message), 'danger'));
    });
    var timer = setInterval(function () { charger().catch(function () {}); }, 5000);
    window.addEventListener('pagehide', function () { clearInterval(timer); });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var input = $('#msg', form);
      var texte = input.value.trim();
      if (!texte) return;
      input.value = '';
      try {
        await RD.post('/missions/' + mid + '/messages', { contenu: texte });
        charger();
      } catch (err) {
        input.value = texte;
        var n = notice('⚠ ' + RD.esc(err.message), 'danger');
        form.parentNode.insertBefore(n, form);
        setTimeout(function () { n.remove(); }, 5000);
      }
    });
  }

  /* ---------- CALL ---------- */
  function pageCall() {
    if (!RD.exigeAuth()) return;
    var mid = q.get('mission');
    var status = $('.call-status');
    var timerEl = $('.call-timer');
    var btnStart = null;
    if (!mid) return;

    // Simulation : on récupère un vrai token LiveKit côté API, UI = appel simulé.
    var zone = document.createElement('div');
    zone.style.marginTop = '18px';
    document.querySelector('.call-screen').appendChild(zone);
    zone.innerHTML = '<button class="btn btn-primary" type="button">Démarrer l’appel</button>' +
      '<p style="font-size:12px;color:var(--text-muted)">Appel LiveKit — le jeton est demandé à l’API.</p>';
    btnStart = zone.querySelector('button');
    btnStart.addEventListener('click', async function () {
      btnStart.disabled = true;
      try {
        var d = await RD.post('/missions/' + mid + '/call-token', {});
        zone.innerHTML = '<div class="notice info">✅ Jeton LiveKit obtenu — rejoignez la room depuis un client WebRTC.<br><small>' + RD.esc(JSON.stringify(d).slice(0, 200)) + '…</small></div>';
        if (timerEl) timerEl.textContent = 'En cours';
      } catch (err) {
        zone.innerHTML = '<div class="notice danger">⚠ ' + RD.esc(err.message) + '</div>';
        btnStart.disabled = false;
      }
    });
  }

  /* ---------- PAYMENT ---------- */
  async function chargerPaiementDeMission(mid) {
    var d = await RD.get('/missions/' + mid);
    var m = d.mission || {};
    var p = m.payment || d.payment;
    if (!p && m.client_id === (RD.user() || {}).id) {
      // Client : creer le paiement (idempotent cote API)
      try {
        p = await RD.post('/payments', { mission_id: m.id, cle_idempotence: crypto.randomUUID() });
      } catch (e) { /* pas grave, on affiche sans */ }
    }
    return { mission: m, payment: p };
  }

  function pagePayment() {
    if (!RD.exigeAuth()) return;
    var mid = q.get('mission') || q.get('id');
    var main = $('.main');
    if (!mid) { main.innerHTML = ''; main.appendChild(notice('Paiement introuvable.', 'danger')); return; }
    loading(main);
    chargerPaiementDeMission(mid).then(function (res) {
      var m = res.mission, p = res.payment;
      main.innerHTML = '';
      if (!p) { main.appendChild(notice('Aucun paiement pour cette mission.', 'info')); return; }

      var u = RD.user() || {};
      var autres = m.intervenant_id === u.id ? m.client : m.intervenant;
      var titre = (m.request && m.request.titre) || 'Mission';
      var statutCle = ['initie', 'sequestre', 'attente_confirmation', 'verse', 'cloture', 'litige', 'rembourse'].indexOf(p.statut);
      var etapes = ['Initie', 'Séquestre', 'Versement', 'Confirmations', 'Clôturé'];
      var nowIdx = { initie: 0, sequestre: 1, attente_confirmation: 3, verse: 3, cloture: 4, litige: 2, rembourse: 4 }[p.statut] || 0;
      var flow = '<div class="state-flow">' + etapes.map(function (s, i) {
        var cls = i < nowIdx ? 'st done' : i === nowIdx ? 'st now' : 'st';
        return '<span class="' + cls + '">' + s + '</span>' + (i < etapes.length - 1 ? '<span class="sep">→</span>' : '');
      }).join('') + '</div>';

      main.appendChild(el(flow +
        '<div class="card pay-summary">' +
        '<div class="pay-row"><span class="k">Mission</span><span>' + RD.esc(titre) + (autres ? ' (' + RD.esc(autres.pseudonyme) + ')' : '') + '</span></div>' +
        '<div class="pay-row"><span class="k">Montant</span><span class="price">' + RD.fmtMontant(p.montant) + '</span></div>' +
        '<div class="pay-row"><span class="k">Statut</span>' + RD.badgePaiement(p.statut) + '</div>' +
        '<div class="pay-row total"><span class="k">Montant séquestré</span><span>' + RD.fmtMontant(p.montant) + '</span></div></div>' +
        '<div class="card"><h3 style="margin:0 0 12px;font-size:15px">Déroulement du paiement</h3>' +
        '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:14px">' +
        '<li><strong>Le client paie</strong> — les fonds sont bloqués (séquestre), pas encore versés.</li>' +
        '<li><strong>L’intervenant travaille</strong> — suivi de chaque étape avec preuves.</li>' +
        '<li><strong>Remise</strong> — code à usage unique à la fin.</li>' +
        '<li><strong>Double confirmation</strong> — réception client puis versement.</li>' +
        '<li><strong>Clôture</strong> — versement finalisé et reçu généré.</li></ol></div>' +
        '<div class="notice info">💡 En cas de litige, un responsable tranche : versement ou remboursement, décision tracée.</div>'
      ));

      var actions = el('<div style="display:flex;gap:10px;margin-top:12px"></div>');
      if (m.client_id === u.id && p.statut === 'sequestre') {
        actions.appendChild(el('<a class="btn btn-primary" href="payment-confirm.html?payment=' + p.id + '&mission=' + m.id + '" style="flex:1;text-decoration:none">Confirmer la remise</a>'));
      }
      if (['sequestre', 'attente_confirmation'].indexOf(p.statut) !== -1) {
        actions.appendChild(el('<a class="btn btn-outline" href="litige.html?payment=' + p.id + '" style="flex:1;text-decoration:none">⚖ Ouvrir un litige</a>'));
      }
      if (m.intervenant_id === u.id && p.statut === 'attente_confirmation') {
        var bPay = el('<button class="btn btn-primary" type="button" style="flex:1">Confirmer le versement</button>');
        bPay.addEventListener('click', async function () {
          bPay.disabled = true;
          try { await RD.post('/payments/' + p.id + '/confirm-payout', {}); location.reload(); }
          catch (err) { RD.erreur(actions.parentNode, err); bPay.disabled = false; }
        });
        actions.appendChild(bPay);
      }
      main.appendChild(actions);
      main.appendChild(el('<p style="text-align:center;font-size:12px;color:var(--text-muted);margin:12px 0 0">Paiement simulé — aucun argent réel n’est débité.</p>'));
    }).catch(function (err) { fail(main, err); });
  }

  function pagePaymentConfirm() {
    if (!RD.exigeAuth()) return;
    var pid = q.get('payment');
    var mid = q.get('mission');
    var form = $('form');
    if (!pid && mid) {
      // resoudre le paiement via la mission
      chargerPaiementDeMission(mid).then(function (res) {
        if (res.payment) { pid = res.payment.id; history.replaceState(null, '', 'payment-confirm.html?payment=' + pid + '&mission=' + mid); }
      });
    }
    if (!form) return;
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!pid) { RD.erreur(form, new Error('Paiement introuvable — rechargez depuis la mission.')); return; }
      var code = $('#code').value.replace(/\D/g, '');
      var btn = $('button[type=submit]', form);
      btn.disabled = true;
      try {
        await RD.post('/payments/' + pid + '/confirm-reception', { code_remise: code });
        location.href = 'payment.html?mission=' + (mid || '');
      } catch (err) {
        RD.erreur(form, err);
        btn.disabled = false;
      }
    });
  }

  function pageLitige() {
    if (!RD.exigeAuth()) return;
    var pid = q.get('payment');
    var form = $('form');
    if (!pid || !form) return;
    var choix = '';
    $$('.type-card', form).forEach(function (c) {
      c.addEventListener('click', function () {
        $$('.type-card', form).forEach(function (x) { x.setAttribute('aria-checked', 'false'); x.style.borderColor = ''; });
        c.setAttribute('aria-checked', 'true');
        c.style.borderColor = 'var(--danger)';
        choix = c.querySelector('.t-name').textContent;
      });
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var desc = $('#desc').value.trim();
      if (!choix || !desc) { RD.erreur(form, new Error('Choisissez un motif et décrivez la situation.')); return; }
      var btn = $('button[type=submit]', form);
      btn.disabled = true;
      try {
        await RD.post('/payments/' + pid + '/dispute', { motif: choix + ' — ' + desc });
        location.href = 'payment.html';
      } catch (err) { RD.erreur(form, err); btn.disabled = false; }
    });
    var annuler = $('button.btn-ghost', form);
    if (annuler) annuler.addEventListener('click', function () { history.back(); });
  }

  /* ---------- ADMIN ---------- */
  function pageAdmin() {
    if (!RD.exigeAuth()) return;
    if (!estAdmin()) {
      var main0 = $('.main');
      if (main0) { main0.innerHTML = ''; main0.appendChild(notice('Accès réservé au back-office.', 'danger')); }
      return;
    }
    var main = $('.main');
    var cards = $$('.card', main).filter(function (c) { return c.querySelector('h2') === null && c.textContent.match(/^\d+|%$/m); });
    // Remplir les 4 KPI
    var kpis = main.querySelectorAll('.grid-2 .card');
    function setKpi(i, html) { if (kpis[i]) kpis[i].innerHTML = html; }
    RD.get('/admin/accounts?statut=en_attente&per_page=1').then(function (d) {
      setKpi(0, '<div style="font-size:22px;font-weight:700">' + ((d.meta && d.meta.total) || 0) + '</div><div style="font-size:12px;color:var(--text-muted)">Comptes en attente</div>');
    }).catch(function () {});
    RD.get('/admin/alerts?per_page=50').then(function (d) {
      var recent = ((d.data || []).filter(function (a) { return !a.traitee_at && a.statut !== 'traitee'; })).length;
      setKpi(1, '<div style="font-size:22px;font-weight:700;color:var(--warning)">' + recent + '</div><div style="font-size:12px;color:var(--text-muted)">Alertes ouvertes</div>');
    }).catch(function () {});
    RD.get('/admin/disputes?per_page=1').then(function (d) {
      setKpi(2, '<div style="font-size:22px;font-weight:700;color:var(--danger)">' + ((d.meta && d.meta.total) || 0) + '</div><div style="font-size:12px;color:var(--text-muted)">Litiges ouverts</div>');
    }).catch(function () {});
    RD.get('/admin/moderation/metrics').then(function (d) {
      var pct = d.rappel != null ? Math.round(d.rappel * 100) + ' %' : '—';
      setKpi(3, '<div style="font-size:22px;font-weight:700;color:var(--success)">' + pct + '</div><div style="font-size:12px;color:var(--text-muted)">Rappel détecteur (corpus ' + (d.corpus_size || 60) + ')</div>');
    }).catch(function () {});
  }

  function pageAdminAccounts() {
    if (!RD.exigeAuth() || !estAdmin()) return;
    var main = $('.main');
    var carte = main.querySelector('.card');
    loading(carte);
    function charger() {
      RD.get('/admin/accounts?statut=en_attente&per_page=50').then(function (d) {
        carte.innerHTML = '';
        var items = d.data || [];
        if (!items.length) { carte.innerHTML = '<p style="color:var(--text-muted);font-size:14px">Aucun compte en attente.</p>'; return; }
        items.forEach(function (usr) {
          var row = el(
            '<div class="list-row" style="align-items:flex-start;padding:14px 0">' +
            '<span class="avatar" aria-hidden="true">' + RD.initial(usr.pseudonyme) + '</span>' +
            '<div class="grow"><div class="t">' + RD.esc(usr.pseudonyme) + ' <span class="badge badge-info">En attente</span></div>' +
            '<div class="s">' + RD.esc(usr.email || '') + ' · intervenant</div>' +
            '<div class="actions" style="display:flex;gap:6px;margin-top:8px">' +
            '<button class="btn btn-sm btn-primary" type="button">Approuver</button>' +
            '<button class="btn btn-sm btn-outline" type="button">Rejeter</button></div></div></div>'
          );
          var [bOk, bKo] = row.querySelectorAll('button');
          bOk.addEventListener('click', function () {
            bOk.disabled = bKo.disabled = true;
            RD.post('/admin/accounts/' + usr.id + '/validate', { decision: 'valide' })
              .then(charger).catch(function (err) { RD.erreur(row, err); bOk.disabled = bKo.disabled = false; });
          });
          bKo.addEventListener('click', function () {
            var motif = prompt('Motif du rejet (optionnel) :', '');
            if (motif === null) return;
            bOk.disabled = bKo.disabled = true;
            RD.post('/admin/accounts/' + usr.id + '/validate', { decision: 'rejete', motif_refus: motif || null })
              .then(charger).catch(function (err) { RD.erreur(row, err); bOk.disabled = bKo.disabled = false; });
          });
          carte.appendChild(row);
        });
      }).catch(function (err) { fail(carte, err); });
    }
    charger();
  }

  function pageAdminAlerts() {
    if (!RD.exigeAuth() || !estAdmin()) return;
    var main = $('.main');
    var carte = main.querySelector('.card');
    loading(carte);
    RD.get('/admin/alerts?per_page=50').then(function (d) {
      carte.innerHTML = '';
      var items = (d.data || []).filter(function (a) { return a.statut !== 'traitee'; });
      if (!items.length) { carte.innerHTML = '<p style="color:var(--text-muted);font-size:14px">Aucune alerte ouverte.</p>'; return; }
      var ouvertes = items.length;
      var noticeEl = main.querySelector('.notice');
      if (noticeEl) noticeEl.innerHTML = '⚠ ' + ouvertes + ' alerte' + (ouvertes > 1 ? 's' : '') + ' ouverte' + (ouvertes > 1 ? 's' : '') + ' — seuil de récidive : 3 → suspension automatique du compte.';
      items.forEach(function (a) {
        var row = el(
          '<div class="list-row" style="align-items:flex-start;padding:14px 0">' +
          '<span style="font-size:20px" aria-hidden="true">🚫</span>' +
          '<div class="grow"><div class="t">Alerte #' + a.id + ' <span class="badge badge-danger">' + RD.esc(a.type || 'contact') + '</span></div>' +
          '<div class="s">' + RD.esc(a.extrait || '') + (a.score != null ? ' — score ' + Number(a.score).toFixed(2) : '') + (a.message_id ? ' · message #' + a.message_id : '') + '</div>' +
          '<div class="actions" style="display:flex;gap:6px;margin-top:8px">' +
          '<button class="btn btn-sm btn-outline" type="button">Avertir</button>' +
          '<button class="btn btn-sm btn-ghost" type="button">Ignorer</button></div></div></div>'
        );
        var [bWarn, bIgn] = row.querySelectorAll('button');
        function traiter(decision, btn) {
          btn.disabled = true;
          RD.post('/admin/alerts/' + a.id + '/resolve', { decision: decision })
            .then(function () { row.remove(); })
            .catch(function (err) { RD.erreur(row, err); btn.disabled = false; });
        }
        bWarn.addEventListener('click', function () { traiter('avertissement', bWarn); });
        bIgn.addEventListener('click', function () { traiter('ignoree', bIgn); });
        carte.appendChild(row);
      });
      // Metriques detecteur (carte existante en bas)
      RD.get('/admin/moderation/metrics').then(function (mt) {
        var perf = main.querySelectorAll('.card')[1];
        if (perf) perf.innerHTML =
          '<h3 style="margin:0 0 8px;font-size:15px">Performance du détecteur</h3>' +
          '<div class="pay-row"><span class="k">Rappel (corpus ' + (mt.corpus_size || 60) + ' msgs)</span><span class="badge badge-success">' + (mt.rappel != null ? Math.round(mt.rappel * 100) + ' %' : '—') + '</span></div>' +
          '<div class="pay-row"><span class="k">Précision</span><span class="badge badge-success">' + (mt.precision != null ? Math.round(mt.precision * 100) + ' %' : '—') + '</span></div>' +
          '<div class="pay-row"><span class="k">Dernier run</span><span>' + (mt.dernier_run_le ? RD.tempsRelatif(mt.dernier_run_le) : '—') + '</span></div>';
      }).catch(function () {});
    }).catch(function (err) { fail(carte, err); });
  }

  function pageAdminDisputes() {
    if (!RD.exigeAuth() || !estAdmin()) return;
    var main = $('.main');
    var carte = main.querySelector('.card');
    loading(carte);
    RD.get('/admin/disputes?per_page=50').then(function (d) {
      carte.innerHTML = '';
      var items = d.data || [];
      if (!items.length) { carte.innerHTML = '<p style="color:var(--text-muted);font-size:14px">Aucun litige.</p>'; return; }
      items.forEach(function (p) {
        var row = el(
          '<div class="list-row" style="align-items:flex-start;padding:14px 0">' +
          '<span style="font-size:20px" aria-hidden="true">⚖</span>' +
          '<div class="grow"><div class="t">#P-' + p.id + ' — Mission #' + (p.mission_id || '?') + ' <span class="badge badge-danger">Ouvert</span></div>' +
          '<div class="s">Montant séquestré : ' + RD.fmtMontant(p.montant) + '</div>' +
          '<div class="actions" style="display:flex;gap:6px;margin-top:8px">' +
          '<button class="btn btn-sm btn-primary" type="button" data-dec="versement">Verser</button>' +
          '<button class="btn btn-sm btn-outline" type="button" data-dec="remboursement">Rembourser</button></div></div></div>'
        );
        row.querySelectorAll('button').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var dec = btn.dataset.dec;
            var motif = prompt('Motif de la décision (optionnel) :', '');
            if (motif === null) return;
            row.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
            RD.post('/admin/disputes/' + p.id + '/decide', { decision: dec, motif: motif || null })
              .then(function () { row.remove(); })
              .catch(function (err) { RD.erreur(row, err); row.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); });
          });
        });
        carte.appendChild(row);
      });
    }).catch(function (err) { fail(carte, err); });
  }

  /* ---------- PROFILE ---------- */
  function pageProfile() {
    if (!RD.exigeAuth()) return;
    RD.get('/auth/me').then(function (u) {
      var carte = $('.main .card');
      if (!carte) return;
      var lieu = [u.quartier && u.quartier.nom, u.ville && u.ville.nom, u.pays && u.pays.nom].filter(Boolean).join(', ');
      carte.querySelector('.avatar-lg').textContent = RD.initial(u.pseudonyme);
      carte.querySelector('div > div').innerHTML =
        '<div style="font-weight:700;font-size:17px">' + RD.esc(u.pseudonyme) + '</div>' +
        '<div style="font-size:13px;color:var(--text-muted)">' + RD.esc(u.role) + (lieu ? ' · ' + RD.esc(lieu) : '') + '</div>' +
        '<div style="font-size:13px;color:var(--text-muted)">Statut : ' + RD.esc(u.statut) + '</div>';
    }).catch(function () {});
    RD.setSession({ token: RD.token(), user: RD.user() });
    var logoutLink = $('.list-row[href="login.html"]');
    if (logoutLink) {
      logoutLink.addEventListener('click', async function (e) {
        e.preventDefault();
        try { await RD.post('/auth/logout', {}); } catch (err) {}
        RD.clearSession();
        location.href = 'login.html';
      });
    }
  }

  /* ---------- DISPATCH ---------- */
  var pages = {
    login: pageLogin,
    register: pageRegister,
    otp: pageOtp,
    index: pageIndex,
    install: pageInstall,
    offline: pageOffline,
    home: pageHome,
    'new-request': pageNewRequest,
    'request-detail': pageRequestDetail,
    missions: pageMissions,
    mission: pageMission,
    'chat-list': pageChatList,
    chat: pageChat,
    call: pageCall,
    payment: pagePayment,
    'payment-confirm': pagePaymentConfirm,
    litige: pageLitige,
    admin: pageAdmin,
    'admin-accounts': pageAdminAccounts,
    'admin-alerts': pageAdminAlerts,
    'admin-disputes': pageAdminDisputes,
    profile: pageProfile,
  };

  if (pages[page]) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', pages[page]);
    } else {
      pages[page]();
    }
  }
})();
