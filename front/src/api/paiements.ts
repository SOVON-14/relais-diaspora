import { requete } from './client'
import type { Paiement, StatutPaiement } from './missions'

export type { Paiement, StatutPaiement }

export type DonneesPaiement = {
  mission_id: number
  montant?: number
  cle_idempotence: string
}

export async function creerPaiement(donnees: DonneesPaiement): Promise<Paiement> {
  return requete('/payments', {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
}

export async function chargerPaiement(id: number): Promise<Paiement> {
  return requete(`/payments/${id}`)
}

export async function confirmerReception(paiementId: number, codeRemise: string): Promise<Paiement> {
  return requete(`/payments/${paiementId}/confirm-reception`, {
    method: 'POST',
    body: JSON.stringify({ code_remise: codeRemise }),
  })
}

export async function confirmerVersement(paiementId: number): Promise<Paiement> {
  return requete(`/payments/${paiementId}/confirm-payout`, { method: 'POST', body: '{}' })
}

export async function ouvrirLitige(paiementId: number, motif: string): Promise<Paiement> {
  return requete(`/payments/${paiementId}/dispute`, {
    method: 'POST',
    body: JSON.stringify({ motif }),
  })
}
