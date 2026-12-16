export const API_URL: string =
  import.meta.env.VITE_API_URL || `${location.origin}/api/v1`

export class ErreurApi extends Error {
  statut: number
  constructor(message: string, statut: number) {
    super(message)
    this.statut = statut
  }
}

export async function requete(chemin: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const estFormData = options.body instanceof FormData

  const reponse = await fetch(`${API_URL}${chemin}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(estFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const donnees = await reponse.json().catch(() => null)

  if (!reponse.ok) {
    throw new ErreurApi(donnees?.message ?? 'Une erreur est survenue.', reponse.status)
  }
  return donnees
}