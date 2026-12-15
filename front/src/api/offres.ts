import { requete } from './client'
import type { Offre } from './demandes'

export type { Offre }

export type DonneesOffre = {
  prix: number
  delai: string
  message?: string
}

export async function proposerOffre(requestId: number, donnees: DonneesOffre): Promise<Offre> {
  return requete(`/requests/${requestId}/offers`, {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
}

export type ResultatAcceptation = {
  offer: Offre
  mission: { id: number }
}

export async function accepterOffre(offerId: number): Promise<ResultatAcceptation> {
  return requete(`/offers/${offerId}/accept`, { method: 'POST', body: '{}' })
}

export async function retirerOffre(offerId: number): Promise<Offre> {
  return requete(`/offers/${offerId}/withdraw`, { method: 'POST', body: '{}' })
}
