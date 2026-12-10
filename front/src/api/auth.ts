import { requete } from './client'

export type Utilisateur = {
  id: number
  pseudonyme: string
  role: 'client' | 'intervenant' | 'responsable' | 'admin'
  statut: string
}

type ReponseLogin = {
  user: Utilisateur
  token: string
}

export async function login(email: string, password: string): Promise<ReponseLogin> {
  const donnees: ReponseLogin = await requete('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  localStorage.setItem('token', donnees.token)
  return donnees
}


export async function me(): Promise<Utilisateur> {
  return requete('/auth/me')
}

export async function logout(): Promise<void> {
  try {
    await requete('/auth/logout', { method: 'POST' })
  } finally {
    localStorage.removeItem('token')
  }
}