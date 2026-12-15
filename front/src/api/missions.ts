import { requete } from './client'

export type StatutMission =
  | 'attribuee'
  | 'en_cours'
  | 'livree'
  | 'confirmee'
  | 'annulee'
  | 'litige'

export type Mission = {
  id: number
  request_id: number
  offer_id: number | null
  client_id: number
  intervenant_id: number
  statut: StatutMission
  created_at: string
  request?: { id: number; titre: string; type: string }
  client?: { id: number; pseudonyme: string }
  intervenant?: { id: number; pseudonyme: string }
  payment?: PaiementResume | null
}

export type PaiementResume = {
  id: number
  montant: number
  statut: StatutPaiement
}

export type StatutPaiement =
  | 'initie'
  | 'sequestre'
  | 'attente_confirmation'
  | 'verse'
  | 'cloture'
  | 'litige'
  | 'rembourse'

export type Paiement = {
  id: number
  mission_id: number
  montant: number
  statut: StatutPaiement
  preuve_remise: string | null
  cloturee_at: string | null
  created_at?: string
  entries?: { id: number; type: string; montant: number; created_at: string }[]
}

export type TypeEtape = 'depart' | 'etape' | 'preuve' | 'compte_rendu' | 'litige'

export type EtapeMission = {
  id: number
  mission_id: number
  auteur_id: number
  type: TypeEtape
  commentaire: string | null
  chemin_photo: string | null
  position: number
  created_at: string
  auteur?: { id: number; pseudonyme: string }
}

export type Avis = {
  id: number
  mission_id: number
  auteur_id: number
  note: number
  commentaire: string | null
  created_at?: string
}

export type DetailMission = {
  mission: Mission & { payment?: Paiement | null }
  steps: EtapeMission[]
  payment: Paiement | null
  review: Avis | null
}

type ReponseListe<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export async function chargerMissions(filtres: { statut?: StatutMission; page?: number; per_page?: number } = {}): Promise<ReponseListe<Mission>> {
  const params = new URLSearchParams()
  Object.entries(filtres).forEach(([cle, valeur]) => {
    if (valeur !== undefined) params.set(cle, String(valeur))
  })
  const qs = params.toString()
  return requete(`/missions${qs ? `?${qs}` : ''}`)
}

export async function chargerMission(id: number): Promise<DetailMission> {
  return requete(`/missions/${id}`)
}

export type DonneesEtape = {
  type: TypeEtape
  commentaire?: string
  position: number
  photo?: File
}

export async function ajouterEtape(missionId: number, donnees: DonneesEtape): Promise<EtapeMission> {
  if (donnees.photo) {
    const form = new FormData()
    form.append('type', donnees.type)
    if (donnees.commentaire) form.append('commentaire', donnees.commentaire)
    form.append('position', String(donnees.position))
    form.append('photo', donnees.photo)
    return requete(`/missions/${missionId}/steps`, { method: 'POST', body: form })
  }
  return requete(`/missions/${missionId}/steps`, {
    method: 'POST',
    body: JSON.stringify({
      type: donnees.type,
      commentaire: donnees.commentaire ?? null,
      position: donnees.position,
    }),
  })
}

// L'intervenant dépose le code de remise (hashé côté serveur).
export async function deposerCodeRemise(missionId: number, codeRemise: string): Promise<Mission> {
  return requete(`/missions/${missionId}/remise`, {
    method: 'POST',
    body: JSON.stringify({ code_remise: codeRemise }),
  })
}

export type DonneesAvis = {
  note: number
  commentaire?: string
}

export async function deposerAvis(missionId: number, donnees: DonneesAvis): Promise<Avis> {
  return requete(`/missions/${missionId}/review`, {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
}

export async function jetonAppel(missionId: number): Promise<{ token?: string; room?: string; url?: string }> {
  return requete(`/missions/${missionId}/call-token`, { method: 'POST', body: '{}' })
}
