# -*- coding: utf-8 -*-
"""Relais Diaspora — PDF de présentation MCD/MLD (diagrammes + synthèse)."""
import os
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Image,
                                PageBreak, Table, TableStyle)

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "Relais-Diaspora-MCD-MLD.pdf")
DIAG = os.path.join(BASE, "diagrams")

styles = {
    "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=22,
                            alignment=TA_CENTER, spaceAfter=14, textColor=colors.HexColor("#1f2937")),
    "h1": ParagraphStyle("h1", fontName="Helvetica-Bold", fontSize=15,
                         spaceBefore=14, spaceAfter=8, textColor=colors.HexColor("#1a56db")),
    "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=12,
                         spaceBefore=10, spaceAfter=6, textColor=colors.HexColor("#111827")),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=9.5,
                           leading=13.5, spaceAfter=6, alignment=TA_LEFT),
    "cap": ParagraphStyle("cap", fontName="Helvetica-Oblique", fontSize=8.5,
                          alignment=TA_CENTER, textColor=colors.HexColor("#6b7280"),
                          spaceBefore=4, spaceAfter=10),
    "small": ParagraphStyle("small", fontName="Helvetica", fontSize=8,
                            leading=11, textColor=colors.HexColor("#4b5563")),
}


def P(text, style="body"):
    st = style if isinstance(style, ParagraphStyle) else styles[style]
    return Paragraph(text, st)


def diagram(filename, caption, max_w=24 * cm, max_h=15.5 * cm):
    path = os.path.join(DIAG, filename)
    iw, ih = Image(path, width=1, height=1).imageWidth, Image(path, width=1, height=1).imageHeight
    w = min(max_w, iw / 2.2)  # px→pt approx
    h = w * ih / iw
    if h > max_h:
        h = max_h; w = h * iw / ih
    return [Image(path, width=w, height=h), P(caption, "cap")]


story = []

# ---------- Page de garde ----------
story += [Spacer(1, 4 * cm),
          P("RELAIS DIASPORA", "title"),
          P("Modélisation MCD / MLD", ParagraphStyle("t2", parent=styles["title"], fontSize=17)),
          Spacer(1, 0.6 * cm),
          P("PWA de services à distance — paiements séquestrés simulés, chat, appels audio, "
            "protection des contacts", "cap"),
          Spacer(1, 1.2 * cm),
          P("Méthode : Merise (MCD → MLD) · Base : PostgreSQL 16 · Projet 8 jours en binôme",
            "cap"),
          Spacer(1, 2 * cm),
          P("Document de référence pour l'équipe de développement.<br/>"
            "Diagrammes : PNG / SVG / PDF dans <b>diagrams/</b> — sources éditables : "
            "<b>sources/*.puml</b> et <b>generate_diagrams.py</b>.", "small"),
          PageBreak()]

# ---------- 1. Besoins ----------
story += [P("1. Analyse des besoins", "h1"),
          P("Un moteur de demandes unique avec quatre types (course, service, maison vide, "
            "construction), des offres d'intervenants, une mission avec suivi horodaté, "
            "un chat protégé, un paiement à double confirmation et un back-office de "
            "modération. Quatre rôles : client, intervenant, responsable, administrateur."),
          P("Contraintes structurantes : aucun contact exposé (pas de téléphone collecté), "
            "montants en entiers FCFA, journal de paiement immuable, codes OTP hachés."),
          PageBreak()]

# ---------- 2. MCD ----------
story += [P("2. MCD — Modèle Conceptuel de Données", "h1"),
          P("Entités : UTILISATEUR, DEMANDE, DOCUMENT, OTP, ALERTE, ECRITURE. "
            "Associations porteuses : OFFRE, MISSION, ETAPE, MESSAGE, AVIS, PAIEMENT."),
          ]
story += diagram("MCD-Partie-1.png",
                 "Figure 1 — Cœur métier : comptes, demandes, offres, missions, paiement, journal.")
story += [PageBreak()]
story += diagram("MCD-Partie-2.png",
                 "Figure 2 — Communication : chat, étapes/preuves, avis (associations MISSION—UTILISATEUR).")
story += [PageBreak()]
story += diagram("MCD-Partie-3.png",
                 "Figure 3 — Modération et compte : OTP, pièces justificatives, alertes.")
story += [PageBreak()]

# ---------- 3. MLD ----------
story += [P("3. MLD — Modèle Logique de Données", "h1"),
          P("12 tables relationnelles. Clés primaires `id`, clés étrangères sur toutes les "
            "relations, contraintes CHECK pour les énumérations, JSONB pour les champs "
            "variables par type de demande."),
          ]
story += diagram("MLD-Partie-1.png",
                 "Figure 4 — Noyau : users, requests, offers, missions, otps, user_documents.")
story += [PageBreak()]
story += diagram("MLD-Partie-2.png",
                 "Figure 5 — Communication : mission_steps, messages, alerts, reviews.")
story += [PageBreak()]
story += diagram("MLD-Partie-3.png",
                 "Figure 6 — Paiement : payments et payment_entries (append-only).")
story += [PageBreak()]

# ---------- 4. Règles de gestion ----------
story += [P("4. Règles de gestion (extrait)", "h1")]
rg = [
    "RG2 — Une demande passe à « attribuée » quand une offre est acceptée ; les autres offres sont refusées dans la même transaction.",
    "RG3 — Une mission n'existe que si une offre est acceptée ; request_id et offer_id sont uniques.",
    "RG7 — Tout texte (message, description, commentaire, avis) passe le détecteur de contacts avant diffusion ; sinon masquage + alerte.",
    "RG9 — Le paiement suit 6 états : initie → attente_fonds → seqestre → versement_envoye → attente_confirmation → cloture ; litige possible.",
    "RG10 — cle_idempotence unique : un double clic ou webhook rejoué ne produit qu'une seule écriture.",
    "RG11 — Montants en entiers FCFA ; payment_entries est append-only (trigger + droits DB).",
]
for r in rg:
    story.append(P("• " + r))
story.append(Spacer(1, 0.4 * cm))
story.append(P("5. Normalisation : 1FN respectée (details isolé en JSONB validé), 2FN par PK "
               "mono-attribut, 3FN vérifiée — seule redondance assumée : payments.montant, "
               "figé au moment du paiement pour la traçabilité.", "small"))


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#6b7280"))
    canvas.drawString(2 * cm, 1.2 * cm, "Relais Diaspora — MCD / MLD — document de référence")
    canvas.drawRightString(A4[0] - 2 * cm, 1.2 * cm, f"{doc.page}")
    canvas.restoreState()


doc = SimpleDocTemplate(OUT, pagesize=landscape(A4),
                        leftMargin=1.5 * cm, rightMargin=1.5 * cm,
                        topMargin=1.5 * cm, bottomMargin=1.8 * cm,
                        title="Relais Diaspora — MCD/MLD", author="Binôme projet")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print("ok", OUT)
