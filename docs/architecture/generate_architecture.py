# -*- coding: utf-8 -*-
"""Relais Diaspora — Schéma d'architecture système (déploiement Docker)."""
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "diagrams")
os.makedirs(OUT, exist_ok=True)
C_ZONE = "#F3F4F6"; C_ZONE_E = "#9CA3AF"
C_BOX = "#FFFFFF"; C_EDGE = "#374151"
C_APP = "#EFF6FF"; C_APP_E = "#1a56db"
C_DATA = "#F0FDF4"; C_DATA_E = "#16a34a"
C_EXT = "#FFF7ED"; C_EXT_E = "#ea580c"
C_MUT = "#6b7280"

fig, ax = plt.subplots(figsize=(15, 9.5))
ax.set_xlim(0, 15); ax.set_ylim(0, 9.8); ax.axis("off")


def zone(x, y, w, h, title, fill, edge):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.03,rounding_size=0.15",
                 linewidth=1.6, edgecolor=edge, facecolor=fill, linestyle="-", zorder=0))
    ax.text(x + 0.15, y + h - 0.28, title, fontsize=10, fontweight="bold",
            color=edge, va="center", zorder=1)


def svc(x, y, w, h, title, sub, fill, edge, fs=8.6):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.1",
                 linewidth=1.2, edgecolor=edge, facecolor=fill, zorder=2))
    ax.text(x + w / 2, y + h - 0.32, title, fontsize=fs, fontweight="bold",
            ha="center", va="center", color="#111827", zorder=3)
    ax.text(x + w / 2, y + h / 2 - 0.25, sub, fontsize=6.8, ha="center", va="center",
            color=C_MUT, zorder=3)


def actor(x, y, w, h, title, sub):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.4",
                 linewidth=1.4, edgecolor=C_EXT_E, facecolor=C_EXT,
                 linestyle=(0, (5, 3)), zorder=2))
    ax.text(x + w / 2, y + h - 0.3, title, fontsize=8.6, fontweight="bold",
            ha="center", va="center", color="#7c2d12", zorder=3)
    ax.text(x + w / 2, y + h / 2 - 0.2, sub, fontsize=6.8, ha="center", va="center",
            color=C_MUT, zorder=3)


def link(p1, p2, label, color="#4b5563", dy=0.0):
    ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle="<|-|>", mutation_scale=12,
                 linewidth=1.3, color=color, shrinkA=2, shrinkB=2, zorder=1))
    mx, my = (p1[0]+p2[0])/2, (p1[1]+p2[1])/2 + dy
    ax.text(mx, my, label, fontsize=7.4, ha="center", va="center",
            bbox=dict(fc="white", ec="none", alpha=0.9, pad=0.7), zorder=5)


# ---------- Acteurs ----------
actor(0.2, 7.6, 2.0, 1.7, "CLIENT", "PWA React\n(demande, chat,\npaiement)")
actor(0.2, 4.4, 2.0, 1.7, "INTERVENANT", "PWA React\n(offres, étapes,\nremise)")
actor(0.2, 1.2, 2.0, 1.7, "RESPONSABLE /\nADMIN", "back-office\n(validation,\nalertes, litiges)")

# ---------- EDGE ----------
zone(2.9, 1.0, 4.6, 8.3, "RÉSEAU « EDGE » — seuls WAF et LiveKit publient des ports", C_ZONE, C_ZONE_E)
svc(3.2, 7.6, 4.0, 1.6, "WAF — ModSecurity + OWASP CRS", "HTTPS · filtrage requêtes · DetectionOnly J2 → On J7", C_APP, C_APP_E)
svc(3.2, 5.2, 4.0, 1.6, "Nginx", "PWA statique · reverse proxy /api · /websocket", "#FFFFFF", C_EDGE)
svc(3.2, 2.4, 4.0, 1.6, "LiveKit (SFU)", "appels audio WebRTC · jetons courts · TURN\nhors WAF (média temps réel)", C_EXT, C_EXT_E)
ax.text(5.2, 1.35, "ports publiés : 443 (HTTPS), ports LiveKit", fontsize=7,
        color=C_MUT, ha="center", style="italic")

# ---------- APP ----------
zone(8.0, 1.0, 4.4, 8.3, "RÉSEAU « APP » — privé, pas de port public", C_APP, C_APP_E)
svc(8.3, 7.2, 3.8, 1.5, "API Laravel 13 (/api/v1)", "Sanctum · Form Requests · Policies\nmodules : Identité, Demandes,\nMessagerie, Modération, Paiement", C_APP, C_APP_E)
svc(8.3, 5.2, 3.8, 1.3, "Laravel Reverb + Echo", "WebSocket : notifications\n« nouveau message / étape »", "#FFFFFF", C_EDGE)
svc(8.3, 3.6, 3.8, 1.3, "Worker (queues Redis)", "webhooks PSP · relances ·\nnotifications", "#FFFFFF", C_EDGE)
svc(8.3, 2.0, 3.8, 1.3, "Simulateur PSP", "webhook HMAC signé ·\nsuccès / échec / retard / rejeu", C_EXT, C_EXT_E)

# ---------- DATA ----------
zone(12.9, 1.0, 1.9, 8.3, "RÉSEAU « DATA »", C_DATA, C_DATA_E)
ax.text(13.85, 8.75, "internal: true", fontsize=7.5, ha="center",
        fontweight="bold", color="#16a34a")
svc(13.1, 6.6, 1.5, 1.4, "PostgreSQL 16", "données métier\njournal paiements", C_DATA, C_DATA_E, fs=7.6)
svc(13.1, 4.4, 1.5, 1.4, "Redis", "cache · sessions ·\nfiles", C_DATA, C_DATA_E, fs=7.6)
svc(13.1, 2.2, 1.5, 1.4, "Volume privé", "photos · reçus\n(disque Laravel)", C_DATA, C_DATA_E, fs=7.6)
ax.text(13.85, 1.35, "aucun port publié", fontsize=6.8, ha="center",
        color=C_MUT, style="italic")

# ---------- Liens ----------
link((2.2, 8.2), (3.2, 8.3), "HTTPS / PWA")
link((2.2, 5.2), (3.2, 6.0), "HTTPS / API")
link((2.2, 1.9), (3.2, 3.0), "WebRTC")
link((7.2, 8.3), (8.3, 7.9), "")
link((7.2, 6.0), (8.3, 5.9), "")
link((7.2, 3.0), (8.3, 2.8), "")
link((7.6, 7.9), (8.3, 7.2), "", dy=0.0)
# app -> data
for y in (7.4, 5.5, 3.0):
    ax.annotate("", xy=(13.1, y), xytext=(12.1, y),
                arrowprops=dict(arrowstyle="->", color="#16a34a", lw=1.2))
ax.text(12.6, 7.7, "SQL", fontsize=6.8, color="#16a34a", ha="center")
# simulateur -> api webhook
ax.annotate("", xy=(8.3, 2.7), xytext=(8.3, 2.0),
            arrowprops=dict(arrowstyle="->", color="#ea580c", lw=1.2, connectionstyle="arc3,rad=-0.3"))
ax.text(7.7, 2.35, "webhook signé HMAC", fontsize=6.8, color="#ea580c", ha="right")

# légende bas
ax.text(0.2, 0.55, "Flux : le chat transite par l'API REST (le WAF n'inspecte pas le WebSocket) ; Reverb ne notifie que « nouveau message ».\n"
                   "LiveKit est hors WAF : jeton court par appel, TURN masquant les IP, aucun enregistrement.",
        fontsize=7.4, color=C_MUT, style="italic")

for ext in ("png", "svg", "pdf"):
    kw = dict(dpi=300) if ext == "png" else {}
    fig.savefig(os.path.join(OUT, f"Architecture-Systeme.{ext}"), bbox_inches="tight", **kw)
print("ok Architecture-Systeme")
