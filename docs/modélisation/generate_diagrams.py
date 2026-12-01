# -*- coding: utf-8 -*-
"""
Relais Diaspora — Générateur des diagrammes MCD / MLD (Merise).
Sortie : PNG (300 dpi), SVG et PDF par diagramme, dans diagrams/.
Source éditable : ce fichier. Relancer : python generate_diagrams.py
"""
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "diagrams")
os.makedirs(OUT, exist_ok=True)

C_ENT = "#E8F0FE"; C_ENT_B = "#1a56db"
C_ASO = "#FEF3C7"; C_ASO_B = "#b45309"
C_TAB = "#FFFFFF"; C_TAB_H = "#1f2937"
C_TXT = "#111827"; C_MUT = "#6b7280"

RECTS = []  # rectangles occupés, pour éviter que les badges ne les recouvrent


def _inside_any(x, y, margin=0.28):
    return any(r[0] - margin < x < r[0] + r[2] + margin and
               r[1] - margin < y < r[1] + r[3] + margin for r in RECTS)


def _card(ax, x, y, card, alt):
    """Place un badge ; si (x,y) touche une boîte, essaie la position alternative."""
    if _inside_any(x, y):
        x, y = alt
    ax.text(x, y, card, fontsize=8.5, fontweight="bold", color=C_ASO_B, ha="center",
            va="center", bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.6), zorder=5)


def box(ax, x, y, w, h, title, attrs, kind="entity"):
    RECTS.append((x, y, w, h))
    face, edge, lw, ls = (C_ASO, C_ASO_B, 1.4, (0, (4, 2))) if kind == "assoc" \
        else (C_ENT, C_ENT_B, 1.4, "-")
    ax.add_patch(FancyBboxPatch((x, y), w, h,
                 boxstyle="round,pad=0.02,rounding_size=0.12",
                 linewidth=lw, edgecolor=edge, facecolor=face, linestyle=ls, zorder=2))
    ax.add_patch(FancyBboxPatch((x, y + h - 0.40), w, 0.40, boxstyle="square,pad=0",
                 linewidth=0, facecolor=edge, zorder=3))
    ax.text(x + w / 2, y + h - 0.20, title, ha="center", va="center",
            fontsize=9.5, fontweight="bold", color="white", zorder=4)
    for i, a in enumerate(attrs):
        ax.text(x + 0.12, y + h - 0.68 - i * 0.26, a, fontsize=8,
                color=C_TXT, va="center", zorder=4)
    return (x, y, w, h)


def table(ax, x, y, w, name, cols):
    """Table MLD. cols = [(colonne, marqueurs)] ; PK rouge, FK bleu."""
    row_h, head_h = 0.30, 0.45
    h = head_h + row_h * len(cols) + 0.05
    RECTS.append((x, y, w, h))
    ax.add_patch(FancyBboxPatch((x, y), w, h,
                 boxstyle="round,pad=0.02,rounding_size=0.08",
                 linewidth=1.2, edgecolor="#374151", facecolor=C_TAB, zorder=2))
    ax.add_patch(FancyBboxPatch((x, y + h - head_h), w, head_h, boxstyle="square,pad=0",
                 linewidth=0, facecolor=C_TAB_H, zorder=3))
    ax.text(x + w / 2, y + h - head_h / 2, name, ha="center", va="center",
            fontsize=9.5, fontweight="bold", color="white", zorder=4)
    for i, (cname, mark) in enumerate(cols):
        yy = y + h - head_h - row_h * (i + 0.5)
        color = "#dc2626" if "PK" in mark else ("#2563eb" if "FK" in mark else C_TXT)
        ax.text(x + 0.10, yy, cname, fontsize=7.4, va="center", zorder=4, color=color)
        ax.text(x + w - 0.08, yy, mark, fontsize=6.6, va="center", ha="right",
                zorder=4, color=color, fontweight="bold")
    return (x, y, w, h)


def _cards(ax, pt, ux, uy, px, py, card, s):
    ax.text(pt[0] + ux * s * 0.5 + px * 0.30, pt[1] + uy * s * 0.5 + py * 0.30,
            card, fontsize=8.5, fontweight="bold", color=C_ASO_B, ha="center",
            va="center", bbox=dict(fc="white", ec="none", alpha=0.85, pad=0.6), zorder=5)


def rel(ax, p1, p2, card1, card2, label="", mid=None, lw=1.2):
    """Relation MCD droite : card1 près de p1, card2 près de p2."""
    ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle="-|>", mutation_scale=11,
                 linewidth=lw, color="#4b5563", shrinkA=2, shrinkB=2, zorder=1))
    dx, dy = p2[0] - p1[0], p2[1] - p1[1]
    L = max((dx * dx + dy * dy) ** 0.5, 1e-6)
    ux, uy = dx / L, dy / L
    px, py = -uy, ux
    bx1, by1 = p1[0] + ux * 0.15 + px * 0.45, p1[1] + uy * 0.15 + py * 0.45
    bx2, by2 = p1[0] + ux * 0.15 - px * 0.45, p1[1] + uy * 0.15 - py * 0.45
    _card(ax, bx1, by1, card1, (bx2, by2))
    cx1, cy1 = p2[0] - ux * 0.15 - px * 0.45, p2[1] - uy * 0.15 - py * 0.45
    cx2, cy2 = p2[0] - ux * 0.15 + px * 0.45, p2[1] - uy * 0.15 + py * 0.45
    _card(ax, cx1, cy1, card2, (cx2, cy2))
    if label:
        mx, my = mid if mid else ((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2)
        ax.text(mx, my, label, fontsize=7.4, color=C_MUT, ha="center", va="center",
                style="italic", bbox=dict(fc="white", ec="none", alpha=0.9, pad=0.8), zorder=5)


def route(ax, pts, card1="", card2="", label="", dashed=False, color="#4b5563"):
    """Relation en polyligne (coude) ; flèche à la fin. cards optionnelles."""
    ls = (0, (4, 2)) if dashed else "-"
    for i in range(len(pts) - 1):
        ax.plot([pts[i][0], pts[i + 1][0]], [pts[i][1], pts[i + 1][1]],
                color=color, lw=1.1, ls=ls, zorder=1)
    ax.add_patch(FancyArrowPatch(pts[-2], pts[-1], arrowstyle="-|>", mutation_scale=10,
                 color=color, linewidth=1.1, ls=ls, shrinkA=2, shrinkB=2, zorder=1))
    if card1:
        p, q = pts[0], pts[1]
        L = max(((q[0]-p[0])**2 + (q[1]-p[1])**2) ** 0.5, 1e-6)
        ux, uy = (q[0]-p[0])/L, (q[1]-p[1])/L
        px, py = -uy, ux
        _card(ax, p[0] + ux*0.15 + px*0.4, p[1] + uy*0.15 + py*0.4, card1,
              (p[0] + ux*0.15 - px*0.4, p[1] + uy*0.15 - py*0.4))
    if card2:
        p, q = pts[-1], pts[-2]
        L = max(((p[0]-q[0])**2 + (p[1]-q[1])**2) ** 0.5, 1e-6)
        ux, uy = (p[0]-q[0])/L, (p[1]-q[1])/L
        px, py = -uy, ux
        _card(ax, p[0] - ux*0.30 - px*0.4, p[1] - uy*0.30 - py*0.4, card2,
              (p[0] - ux*0.30 + px*0.4, p[1] - uy*0.30 + py*0.4))
    if label:
        # milieu du plus long segment
        segs = [((pts[i][0]+pts[i+1][0])/2, (pts[i][1]+pts[i+1][1])/2,
                 abs(pts[i+1][0]-pts[i][0])+abs(pts[i+1][1]-pts[i][1]))
                for i in range(len(pts)-1)]
        mx, my, _ = max(segs, key=lambda s: s[2])
        ax.text(mx + 0.12, my + 0.10, label, fontsize=6.8, color=C_MUT,
                ha="left", style="italic", zorder=5)


def fk(ax, pts, label="", dashed=False):
    route(ax, pts, "", "", label, dashed=dashed, color="#2563eb")


def save(fig, name):
    for ext, kw in [("png", dict(dpi=300)), ("svg", {}), ("pdf", {})]:
        fig.savefig(os.path.join(OUT, f"{name}.{ext}"), bbox_inches="tight", **kw)
    plt.close(fig)
    print("ok", name)


def new_ax(w, h):
    RECTS.clear()
    fig, ax = plt.subplots(figsize=(w * 0.92, h * 0.92))
    ax.set_xlim(-0.2, w)
    ax.set_ylim(-0.2, h)
    ax.axis("off")
    return fig, ax


def note(ax, x, y, text, w=None, fs=7.4):
    ax.text(x, y, text, fontsize=fs, color=C_MUT, style="italic", ha="left", va="bottom")


# ================================================================ MCD 1 — Cœur métier
U_FULL = ["#id", "*pseudonyme", "*email (jamais exposé)", "*mot_de_passe", "*role",
          "*statut", "consentement_le", "langue", "supprime_le"]

fig, ax = new_ax(17, 10)
u = box(ax, 0.3, 3.4, 3.4, 4.8, "UTILISATEUR", U_FULL)
d = box(ax, 6.0, 5.6, 4.2, 3.3, "DEMANDE", ["#id", "*type (4 types)", "*titre",
        "*description", "lieu", "budget_plafond", "delai_souhaite", "*statut", "details{}"])
o = box(ax, 6.0, 1.3, 4.2, 3.0, "OFFRE (association porteuse)",
        ["*prix (FCFA)", "*delai", "message", "*statut", "dates"], "assoc")
m = box(ax, 11.6, 4.8, 3.9, 3.1, "MISSION (association porteuse)",
        ["*statut (8 états)", "code_remise_hash", "adresse_visible_le", "cloturee_le"], "assoc")
p = box(ax, 11.6, 1.0, 3.9, 2.5, "PAIEMENT (association porteuse)",
        ["*montant (FCFA)", "*statut (6 états)", "*cle_idempotence", "preuve_remise", "dates"], "assoc")
e = box(ax, 11.6, 8.0, 3.9, 1.9, "ECRITURE", ["#id", "*sens", "*montant", "*reference", "*motif"])

rel(ax, (3.7, 6.4), (6.0, 7.0), "(1,1)", "(1,N)", "CREE")                 # U—DEMANDE
rel(ax, (3.7, 4.4), (6.0, 3.0), "(1,1)", "(1,N)", "PROPOSE", mid=(4.6, 3.2))  # U—OFFRE (intervenant)
rel(ax, (8.0, 5.6), (8.0, 4.3), "(1,1)", "(0,N)", "REÇOIT", mid=(8.7, 5.0))  # DEMANDE—OFFRE
rel(ax, (10.2, 6.6), (11.6, 6.2), "(1,1)", "(0,1)", "EXECUTE", mid=(10.9, 6.9))  # DEMANDE—MISSION
rel(ax, (10.2, 3.9), (11.6, 5.2), "(1,1)", "(0,1)", "OFFRE_ACCEPTEE", mid=(10.9, 3.6))  # OFFRE—MISSION
rel(ax, (13.5, 4.8), (13.5, 3.5), "(1,1)", "(0,1)", "GENERE", mid=(14.4, 4.1))  # MISSION—PAIEMENT
route(ax, [(15.5, 2.2), (16.4, 2.2), (16.4, 8.9), (15.5, 8.9)], "(1,1)", "(1,N)",
      "JOURNALISE")                                                          # PAIEMENT—ECRITURE
note(ax, 0.3, 0.4, "Cartes : UTILISATEUR(1,1)—(1,N)DEMANDE · DEMANDE(1,1)—(0,N)OFFRE—(1,1)UTILISATEUR(rôle intervenant)\n"
                  "DEMANDE(1,1)—(0,1)MISSION · OFFRE(1,1)—(0,1)MISSION · MISSION(1,1)—(0,1)PAIEMENT · PAIEMENT(1,1)—(1,N)ECRITURE",
     fs=7.6)
save(fig, "MCD-Partie-1")

# ================================================================ MCD 2 — Communication post-mission
fig, ax = new_ax(15, 8)
u2 = box(ax, 0.3, 3.6, 3.2, 2.2, "UTILISATEUR", ["#id", "*role", "*pseudonyme"])
m2 = box(ax, 5.2, 3.6, 3.8, 2.4, "MISSION", ["*statut", "code_remise_hash",
        "adresse_visible_le"], "assoc")
msg = box(ax, 10.0, 4.9, 3.8, 2.3, "MESSAGE (association porteuse)",
          ["*contenu", "*contenu_affiche", "*flag_contact", "trace_le"], "assoc")
st = box(ax, 10.0, 1.3, 3.8, 2.4, "ETAPE (association porteuse)",
         ["*type", "commentaire", "chemin_photo", "*position", "trace_le"], "assoc")
av = box(ax, 5.2, 0.7, 3.8, 1.9, "AVIS (association porteuse)",
         ["*note (1-5)", "commentaire", "trace_le"], "assoc")

rel(ax, (3.5, 5.2), (5.2, 5.2), "(1,1)", "(0,N)", "PARTICIPE", mid=(4.3, 5.6))
rel(ax, (3.5, 4.4), (5.2, 4.4), "(1,1)", "(0,N)", "AUTEUR", mid=(4.3, 4.0))
rel(ax, (9.0, 5.8), (10.0, 6.3), "(1,1)", "(0,N)", "", mid=(9.7, 6.5))          # M—MESSAGE
route(ax, [(2.5, 5.8), (2.5, 7.5), (11.9, 7.5), (11.9, 7.2)], "(1,1)", "(1,N)",
      "ECRIT", dashed=False)                                                   # U—MESSAGE
rel(ax, (9.0, 3.9), (10.0, 2.9), "(1,1)", "(1,N)", "", mid=(9.7, 3.3))          # M—ETAPE
route(ax, [(2.0, 3.6), (2.0, 0.55), (10.0, 0.55), (10.0, 1.4)], "(1,1)", "(1,N)",
      "", dashed=False)                                                        # U—ETAPE (contournement sous AVIS)
rel(ax, (7.1, 3.6), (7.1, 2.6), "(1,1)", "(0,1)", "NOTE", mid=(7.8, 3.1))      # M—AVIS
rel(ax, (3.5, 3.8), (5.2, 1.9), "(1,1)", "(0,N)", "", mid=(4.2, 2.6))           # U—AVIS
note(ax, 0.3, 0.15, "MESSAGE/ETAPE/AVIS sont des associations porteuses entre MISSION et UTILISATEUR (rôle auteur).\n"
                   "Le contenu des MESSAGE est filtré par le détecteur avant diffusion (flag_contact).",
     fs=7.2)
save(fig, "MCD-Partie-2")

# ================================================================ MCD 3 — Comptes, modération, pièces
fig, ax = new_ax(15, 8)
u3 = box(ax, 0.3, 4.8, 3.2, 1.9, "UTILISATEUR", ["#id", "*role", "*pseudonyme", "*statut"])
otp = box(ax, 4.4, 4.8, 3.4, 2.1, "OTP", ["#id", "*objet", "*code_hash", "*expire_le",
          "consomme_le", "tentatives"])
doc = box(ax, 0.3, 2.5, 3.2, 2.0, "DOCUMENT", ["#id", "*type", "*chemin", "*statut", "motif_refus"])
m3 = box(ax, 8.2, 5.2, 3.4, 1.8, "MISSION", ["*statut", "(contexte)"], "assoc")
mg = box(ax, 12.2, 5.2, 2.6, 1.7, "MESSAGE", ["flag_contact", "(contexte)"], "assoc")
al = box(ax, 4.4, 0.8, 3.4, 2.6, "ALERTE", ["#id", "*type", "*extrait", "*score", "*statut",
          "decision", "traitee_le"])

rel(ax, (3.5, 5.7), (4.4, 5.7), "(0,1)", "(0,N)", "GENERE", mid=(3.9, 6.1))      # U—OTP
rel(ax, (1.9, 4.8), (1.9, 4.5), "(1,1)", "(0,N)", "", mid=(2.4, 4.6))           # U—DOCUMENT
rel(ax, (3.5, 5.0), (4.4, 2.4), "(1,1)", "(0,N)", "SIGNALE", mid=(4.0, 3.4))    # U—ALERTE
rel(ax, (9.9, 5.2), (7.8, 3.2), "(0,1)", "(0,N)", "CONCERNE", mid=(8.8, 4.0))   # MISSION—ALERTE
rel(ax, (12.2, 5.2), (7.8, 2.6), "(0,1)", "(0,N)", "", mid=(10.5, 3.4))         # MESSAGE—ALERTE
route(ax, [(2.5, 6.7), (2.5, 7.4), (10.0, 7.4), (10.0, 7.0)], "(1,1)", "(0,N)",
      "PARTICIPE")                                                             # U—MISSION (contexte)
note(ax, 0.3, 0.1, "ALERTE : cibles optionnelles MISSION / MESSAGE / UTILISATEUR(auteur) ; traitée par un responsable.\n"
                  "DOCUMENT : pièce fictive jointe par l'intervenant, validée par un responsable.",
     fs=7.2)
save(fig, "MCD-Partie-3")

# ================================================================ MLD — tables
USERS = [("id", "PK"), ("pseudonyme", "UNIQUE"), ("email", "UNIQUE"),
         ("password_hash", ""), ("role", "CHECK"), ("statut", "CHECK"),
         ("consentement_le", ""), ("langue", ""), ("deleted_at", "NULL"),
         ("created_at / updated_at", "")]
REQUESTS = [("id", "PK"), ("client_id", "FK"), ("type", "CHECK"), ("titre", ""),
            ("description", ""), ("lieu", ""), ("budget_plafond", "NULL"),
            ("delai_souhaite", "NULL"), ("statut", "CHECK"), ("details", "JSONB"),
            ("created_at / updated_at", "")]
OFFERS = [("id", "PK"), ("request_id", "FK"), ("intervenant_id", "FK"),
          ("prix", "CHECK>0"), ("delai", ""), ("message", "NULL"),
          ("statut", "CHECK"), ("created_at / updated_at", "")]
MISSIONS = [("id", "PK"), ("offer_id", "FK UNIQUE"), ("request_id", "FK UNIQUE"),
            ("statut", "CHECK"), ("code_remise_hash", "NULL"),
            ("adresse_visible_le", "NULL"), ("cloturee_le", "NULL"),
            ("created_at / updated_at", "")]
MISSIONS_CTX = [("id", "PK"), ("offer_id", "FK"), ("request_id", "FK UNIQUE"),
                ("statut", "CHECK"), ("…", "voir MLD-1")]
DOCS = [("id", "PK"), ("user_id", "FK"), ("type", "CHECK"), ("chemin", ""),
        ("statut", "CHECK"), ("motif_refus", "NULL"), ("created_at", "")]
OTPS = [("id", "PK"), ("user_id", "FK NULL"), ("email_cible", "NULL"),
        ("objet", "CHECK"), ("code_hash", ""), ("expire_le", ""),
        ("consomme_le", "NULL"), ("tentatives", ""), ("created_at", "")]
STEPS = [("id", "PK"), ("mission_id", "FK"), ("auteur_id", "FK"), ("type", "CHECK"),
         ("commentaire", "NULL"), ("chemin_photo", "NULL"), ("position", ""), ("trace_le", "")]
MSGS = [("id", "PK"), ("mission_id", "FK"), ("auteur_id", "FK"), ("contenu", ""),
        ("contenu_affiche", ""), ("flag_contact", "BOOL"), ("trace_le", "")]
ALERTS = [("id", "PK"), ("type", "CHECK"), ("user_id", "FK"), ("mission_id", "FK NULL"),
          ("message_id", "FK NULL"), ("extrait", ""), ("score", "NUM"), ("statut", "CHECK"),
          ("decision", "NULL"), ("traitee_par", "FK NULL"), ("created_at", "")]
PAY = [("id", "PK"), ("mission_id", "FK UNIQUE"), ("montant", "CHECK>0"),
       ("statut", "CHECK"), ("cle_idempotence", "UNIQUE"), ("preuve_remise", "NULL"),
       ("created_at / updated_at", "")]
ENTRIES = [("id", "PK"), ("payment_id", "FK"), ("sens", "CHECK"), ("montant", ""),
           ("reference", ""), ("motif", ""), ("trace_le", "APPEND-ONLY")]
REVIEWS = [("id", "PK"), ("mission_id", "FK UNIQUE"), ("auteur_id", "FK"),
           ("note", "CHECK 1-5"), ("commentaire", "NULL"), ("trace_le", "")]

# ---- MLD 1 : noyau
fig, ax = new_ax(16, 10)
t_users = table(ax, 0.3, 5.5, 4.2, "users", USERS)
t_req = table(ax, 5.4, 4.9, 5.2, "requests", REQUESTS)
t_off = table(ax, 11.5, 0.4, 4.3, "offers", OFFERS)
t_doc = table(ax, 0.3, 0.4, 4.2, "user_documents", DOCS)
t_mis = table(ax, 5.4, 0.4, 5.2, "missions", MISSIONS)
t_otp = table(ax, 11.5, 5.3, 4.3, "otps", OTPS)

fk(ax, [(4.5, 7.2), (5.4, 7.2)], "client_id")
fk(ax, [(2.4, 5.5), (2.4, 3.0)], "user_id")
fk(ax, [(2.5, 9.0), (2.5, 9.5), (13.6, 9.5), (13.6, 8.5)], "user_id")
fk(ax, [(4.5, 5.8), (4.5, 3.8), (10.9, 3.8), (10.9, 2.0), (11.5, 2.0)], "intervenant_id")
fk(ax, [(10.6, 5.5), (11.0, 5.5), (11.0, 3.3), (12.0, 3.3)], "request_id")
fk(ax, [(8.0, 4.9), (8.0, 3.6)], "request_id")
fk(ax, [(11.5, 2.8), (10.6, 2.4)], "offer_id")
note(ax, 0.3, 0.05, "PK rouge · FK bleue · UNIQUE/CHECK/JSONB en colonne de droite · offers : index unique partiel (request_id) WHERE statut='acceptee'",
     fs=7.4)
save(fig, "MLD-Partie-1")

# ---- MLD 2 : communication & modération
fig, ax = new_ax(16, 9)
t_mis2 = table(ax, 7.4, 6.9, 4.2, "missions (contexte)", MISSIONS_CTX)
t_st = table(ax, 0.3, 5.9, 4.6, "mission_steps", STEPS)
t_msg = table(ax, 11.9, 6.2, 3.9, "messages", MSGS)
t_al = table(ax, 0.3, 1.6, 5.4, "alerts", ALERTS)
t_rv = table(ax, 11.9, 1.6, 3.9, "reviews", REVIEWS)

fk(ax, [(4.9, 7.4), (7.4, 7.4)], "mission_id")
fk(ax, [(11.9, 7.4), (11.6, 7.4)], "mission_id")
fk(ax, [(5.7, 4.4), (7.0, 4.4), (7.0, 5.6), (12.5, 5.6), (12.5, 6.2)], "message_id ?", dashed=True)
fk(ax, [(5.7, 3.6), (6.5, 3.6), (6.5, 4.8), (8.0, 4.8), (8.0, 6.9)], "mission_id")
fk(ax, [(13.0, 3.9), (13.0, 5.4), (9.5, 5.4), (9.5, 6.9)], "mission_id")
# FK vers users (hors figure) : courts pointillés vers le bord + légende
fk(ax, [(0.3, 6.6), (-0.15, 6.6)], "auteur_id → users", dashed=True)
fk(ax, [(0.3, 4.4), (-0.15, 4.4)], "user_id → users", dashed=True)
fk(ax, [(15.8, 7.2), (15.95, 7.2)], "auteur_id → users", dashed=True)
fk(ax, [(13.0, 1.6), (13.0, 1.35)], "auteur_id → users", dashed=True)
note(ax, 0.3, 0.05, "messages / mission_steps : pas d'UPDATE-DELETE (journal) · alerts : cibles optionnelles · reviews : 1 par mission, après clôture",
     fs=7.4)
save(fig, "MLD-Partie-2")

# ---- MLD 3 : paiement
fig, ax = new_ax(14.5, 7)
t_mis3 = table(ax, 0.3, 4.6, 4.0, "missions (contexte)", MISSIONS_CTX)
t_pay = table(ax, 5.6, 4.6, 4.6, "payments", PAY)
t_ent = table(ax, 11.0, 4.6, 3.6, "payment_entries", ENTRIES)
fk(ax, [(4.3, 5.6), (5.6, 5.6)], "mission_id")
fk(ax, [(10.2, 5.6), (11.0, 5.6)], "payment_id")
note(ax, 0.3, 0.1, "payments.montant figé au moment du paiement (= prix de l'offre acceptée) — dénormalisation assumée pour la traçabilité.\n"
                  "payment_entries : append-only (trigger BEFORE UPDATE OR DELETE + rôle DB sans droits d'écriture).",
     fs=7.4)
save(fig, "MLD-Partie-3")

print("terminé ->", OUT)
