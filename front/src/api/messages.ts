import { requete } from './client'

export type Message = {
  id: number
  mission_id: number
  auteur_id: number
  contenu: string
  contenu_affiche: string
  flag_contact: boolean
  created_at: string
  auteur?: { id: number; pseudonyme: string }
}

type ReponseListe<T> = {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export async function chargerMessages(missionId: number, page = 1): Promise<ReponseListe<Message>> {
  return requete(`/missions/${missionId}/messages?page=${page}&per_page=50`)
}

export async function envoyerMessage(missionId: number, contenu: string): Promise<Message> {
  return requete(`/missions/${missionId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ contenu }),
  })
}
