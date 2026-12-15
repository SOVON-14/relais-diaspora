import { requete } from './client'
import type { Utilisateur } from './auth'
import type { Paiement } from './missions'

export type Alerte = {
  id: number
  type: string
  user_id: number | null
  mission_id: number | null
  message_id: number | null
  extrait: string | null
  score: number | null
  statut: string
  decision: string | null
  created_at: string
  traitee_at: string | null
}

export type DocumentAdmin = {
  id: number
  user_id: number
  type: string
  statut: string
  created_at: string
  user?: { id: number; pseudonyme: string }
}

export type MetriquesDetecteur = {
  rappel: number | null
  precision: number | null
  corpus_size: number
  dernier_run_le: string | null
}

type ReponseListe<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export async function comptesEnAttente(page = 1): Promise<ReponseListe<Utilisateur>> {
  return requete(`/admin/accounts?statut=en_attente&page=${page}`)
}

export async function validerCompte(userId: number, decision: 'valide' | 'rejete', motifRefus?: string): Promise<Utilisateur> {
  return requete(`/admin/accounts/${userId}/validate`, {
    method: 'POST',
    body: JSON.stringify({ decision, motif_refus: motifRefus ?? null }),
  })
}

export async function chargerAlertes(page = 1): Promise<ReponseListe<Alerte>> {
  return requete(`/admin/alerts?page=${page}&per_page=50`)
}

export async function resoudreAlerte(alertId: number, decision: string): Promise<Alerte> {
  return requete(`/admin/alerts/${alertId}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ decision }),
  })
}

export async function chargerLitiges(page = 1): Promise<ReponseListe<Paiement>> {
  return requete(`/admin/disputes?page=${page}`)
}

export async function trancherLitige(paiementId: number, decision: 'versement' | 'remboursement', motif?: string): Promise<Paiement> {
  return requete(`/admin/disputes/${paiementId}/decide`, {
    method: 'POST',
    body: JSON.stringify({ decision, motif: motif ?? null }),
  })
}

export async function chargerDocumentsAdmin(page = 1): Promise<ReponseListe<DocumentAdmin>> {
  return requete(`/admin/documents?page=${page}`)
}

export async function deciderDocument(documentId: number, decision: 'acceptee' | 'refusee'): Promise<DocumentAdmin> {
  return requete(`/admin/documents/${documentId}/decide`, {
    method: 'POST',
    body: JSON.stringify({ decision }),
  })
}

export async function metriquesDetecteur(): Promise<MetriquesDetecteur> {
  return requete('/admin/moderation/metrics')
}
