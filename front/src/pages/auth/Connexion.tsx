import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../../api/auth'
import { ErreurApi } from '../../api/client'
import Reveal from '../../components/Reveal'

function Connexion() {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)
  const navigate = useNavigate()

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErreur('')
    setChargement(true)
    try {
      await login(email, motDePasse)
      navigate('/app')
    } catch (e) {
      if (e instanceof ErreurApi) {
        setErreur(e.message)
      } else {
        setErreur('Impossible de joindre le serveur.')
      }
    } finally {
      setChargement(false)
    }
  }

  return (
    <div className="min-h-screen bg-beige flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm">
        <Reveal>
        <h1 className="text-2xl font-bold text-vert mb-2">
          Bienvenue sur Relais Diaspora
        </h1>

        <p className="text-gray-500 mb-6">
          Connectez-vous pour accéder à vos demandes.
        </p>

        <form className="space-y-4" onSubmit={envoyer}>
          <div>
            <label className="block text-sm font-medium mb-2">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Votre adresse e-mail"
              className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-vert"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="Votre mot de passe"
              className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-vert"
            />
          </div>

          {erreur && (
            <p role="alert" className="text-sm text-red-700">
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-60 btn-press"
          >
            {chargement ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Vous n'avez pas encore de compte ?{' '}
          <Link to="/inscription" className="text-vert font-bold hover:underline">
            Créer un compte
          </Link>
        </p>
      </Reveal>
      </div>
    </div>
  )
}

export default Connexion