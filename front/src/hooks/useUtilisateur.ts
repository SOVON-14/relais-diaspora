import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { me } from '../api/auth'
import type { Utilisateur } from '../api/auth'

export function useUtilisateur() {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null)
  const [chargement, setChargement] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/connexion')
      return
    }
    me()
      .then(setUtilisateur)
      .catch(() => navigate('/connexion'))
      .finally(() => setChargement(false))
  }, [navigate])

  return { utilisateur, chargement }
}
