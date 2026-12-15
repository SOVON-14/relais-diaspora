import { requete, API_URL } from './client'

export type Document = {
  id: number
  user_id: number
  type: string
  statut: string
  created_at: string
}

export async function chargerDocuments(): Promise<Document[]> {
  const reponse: { data: Document[] } = await requete('/documents')
  return reponse.data
}

export async function envoyerDocument(fichier: File, type: 'cni' | 'justificatif' | 'autre'): Promise<Document> {
  const form = new FormData()
  form.append('document', fichier)
  form.append('type', type)
  return requete('/documents', { method: 'POST', body: form })
}

// L'URL du fichier nécessite le token en Bearer — on la fetch en blob.
export async function urlFichierDocument(documentId: number): Promise<string> {
  const token = localStorage.getItem('token')
  const reponse = await fetch(`${API_URL}/documents/${documentId}/file`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!reponse.ok) throw new Error('Document indisponible.')
  return URL.createObjectURL(await reponse.blob())
}
