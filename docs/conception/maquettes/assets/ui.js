/* Injecte topbar + bottom nav selon data-page. Usage :
   <body data-page="home" data-title="Accueil"> … <script src="assets/ui.js"></script> */
(function () {
  var body = document.body;
  var page = body.dataset.page || "";
  var title = body.dataset.title || "Relais Diaspora";
  var main = document.querySelector(".main") || document.querySelector("main");

  // Skip link accessibilité
  var skip = document.createElement("a");
  skip.className = "skip-link"; skip.href = "#main";
  skip.textContent = "Aller au contenu";
  document.body.prepend(skip);
  if (main) { main.id = "main"; main.setAttribute("tabindex", "-1"); }

  var pageKey = page === "chat-list" ? "chatList" : page;
  var NAV_PAGES = ["home", "missions", "chatList", "admin", "profile"];

  if (!body.classList.contains("no-chrome") && page) {
    // Topbar avec retour (sauf pages racines)
    var ROOTS = { home: 1, missions: 1, chatList: 1, admin: 1, profile: 1, login: 1 };
    if (!ROOTS[page] && page !== "login") {
      var tb = document.createElement("header");
      tb.className = "topbar";
      tb.innerHTML =
        '<a class="back" href="' + (body.dataset.back || "home.html") + '" aria-label="Retour">‹</a>' +
        '<h1>' + title + '</h1>';
      document.querySelector(".app").prepend(tb);
    } else if (page !== "login") {
      var tb2 = document.createElement("header");
      tb2.className = "topbar";
      tb2.innerHTML = '<h1 style="text-align:center;width:100%">' + title + '</h1>';
      document.querySelector(".app").prepend(tb2);
    }

    // Bottom nav sur les pages principales
    if (NAV_PAGES.indexOf(pageKey) !== -1 || body.dataset.nav === "always") {
      var nav = document.createElement("nav");
      nav.className = "bottomnav";
      nav.setAttribute("aria-label", "Navigation principale");
      var items = [
        ["home", "Accueil", "⌂", "home.html"],
        ["missions", "Missions", "◫", "missions.html"],
        ["chatList", "Messages", "✉", "chat-list.html"],
        ["admin", "Admin", "⚙", "admin.html"],
        ["profile", "Profil", "◉", "profile.html"]
      ];
      nav.innerHTML = items.map(function (it) {
        var cur = it[0] === pageKey ? ' aria-current="page"' : "";
        var badge = it[0] === "chatList" ? '<span class="badge-dot" aria-hidden="true"></span>' : "";
        return '<a href="' + it[3] + '"' + cur + '><span class="icon">' + badge + it[2] + '</span>' + it[1] + '</a>';
      }).join("");
      document.body.appendChild(nav);
    }
  }
})();
