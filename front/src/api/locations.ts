import { requete } from './client'

export type Lieu = {
  id: number
  nom: string
}

type TypeLieu = 'pays' | 'ville' | 'quartier'

export async function chargerLieux(type: TypeLieu, parentId?: number): Promise<Lieu[]> {
  const params = new URLSearchParams({ type })
  if (parentId !== undefined) {
    params.set('parent_id', String(parentId))
  }
  const reponse: { data: Lieu[] } = await requete(`/locations?${params.toString()}`)
  return reponse.data
}