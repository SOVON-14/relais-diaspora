import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { me, logout } from '../api/auth'
import type { Utilisateur } from '../api/auth'

function Accueil() {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null)
  
  const navigate = useNavigate()

  useEffect(() => {
    me()
      .then(setUtilisateur)
      .catch(() => navigate('/connexion'))
  }, [navigate])

  async function deconnecter() {
    await logout()
    navigate('/connexion')
  }

  if (!utilisateur) {
    return (
      <div className="min-h-screen bg-beige flex items-center justify-center">
        <p className="text-vert">Chargement…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-beige flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm">
        <h1 className="text-2xl font-bold text-vert mb-2">
          Bonjour {utilisateur.pseudonyme}
        </h1>
        <p className="text-gray-500 mb-6">Rôle : {utilisateur.role}</p>

        {utilisateur.statut === 'en_attente' && (
          <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-3 mb-6">
            Votre compte intervenant est en attente de validation par l'équipe
            Relais Diaspora. Vous pourrez proposer des offres une fois validé.
          </p>
        )}

        <button
          onClick={deconnecter}
          className="w-full bg-vert text-white font-bold py-3 rounded-xl"
        >
          Se déconnecter
        </button>
      </div>
    </div>
  )
}

export default Accueil