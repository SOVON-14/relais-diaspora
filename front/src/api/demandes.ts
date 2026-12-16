import { requete } from './client'

export type TypeDemande = 'course' | 'service' | 'maison' | 'construction'

export type StatutDemande =
  | 'brouillon'
  | 'publiee'
  | 'attribuee'
  | 'en_cours'
  | 'livree'
  | 'confirmee'
  | 'annulee'

export type DetailsDemande = {
  // course
  articles?: { nom: string; quantite: number }[]
  date_souhaitee?: string
  // service
  categorie?: string
  rendez_vous_le?: string
  // maison
  periode_debut?: string
  periode_fin?: string
  frequence_visite?: string
  adresse?: string
  // construction
  chantier?: string
  devis_requis?: boolean
  [cle: string]: unknown
}

export type Demande = {
  id: number
  type: TypeDemande
  titre: string
  description: string | null
  lieu: string | null
  budget_plafond: number | null
  delai_souhaite: string | null
  statut: StatutDemande
  details: DetailsDemande | null
  quartier_id: number | null
  quartier_nom: string | null
  client_id: number
  created_at: string
  adresse?: string | null
}

export type FiltresDemandes = {
  type?: TypeDemande
  statut?: StatutDemande
  quartier_id?: number
  q?: string
  page?: number
  per_page?: number
}

type ReponseListe<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export async function chargerDemandes(filtres: FiltresDemandes = {}): Promise<ReponseListe<Demande>> {
  const params = new URLSearchParams()
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== '') params.set(cle, String(valeur))
  })
  const qs = params.toString()
  return requete(`/requests${qs ? `?${qs}` : ''}`)
}

export async function chargerDemande(id: number): Promise<{ request: Demande; offers: Offre[] }> {
  return requete(`/requests/${id}`)
}

export type DonneesDemande = {
  type: TypeDemande
  titre: string
  description?: string
  lieu?: string
  budget_plafond?: number
  delai_souhaite?: string
  quartier_nom?: string
  details?: DetailsDemande
  brouillon?: boolean
  publier?: boolean
}

export async function creerDemande(donnees: DonneesDemande): Promise<Demande> {
  return requete('/requests', {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
}

// PATCH n'est accepte que sur une demande en brouillon ; publier:true la passe en 'publiee'.
export async function modifierDemande(id: number, donnees: Partial<DonneesDemande> & { publier?: boolean }): Promise<Demande> {
  return requete(`/requests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(donnees),
  })
}

export async function supprimerDemande(id: number): Promise<void> {
  await requete(`/requests/${id}`, { method: 'DELETE' })
}

export type Offre = {
  id: number
  request_id: number
  intervenant_id: number
  prix: number
  delai: string | null
  message: string | null
  statut: 'proposee' | 'acceptee' | 'refusee' | 'retiree'
  intervenant?: { id: number; pseudonyme: string }
  created_at?: string
}
