import { requete } from './client'

export type Utilisateur = {
  id: number
  pseudonyme: string
  email?: string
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

export type DonneesInscription = {
  pseudonyme: string
  email: string
  password: string
  role: 'client' | 'intervenant'
  consentement: boolean
  langue: string
  pays_nom?: string
  ville_nom?: string
  quartier_nom?: string
}

export async function register(donnees: DonneesInscription): Promise<ReponseLogin> {
  const reponse: ReponseLogin = await requete('/auth/register', {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
  localStorage.setItem('token', reponse.token)
  return reponse
}

export async function verifierOtp(code: string): Promise<void> {
  await requete('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ code, objet: 'inscription' }),
  })
}