import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../../api/auth'
import { ErreurApi } from '../../api/client'
import { chargerLieux } from '../../api/locations'
import type { Lieu } from '../../api/locations'

function Inscription() {
  const [role, setRole] = useState<'client' | 'intervenant' | ''>('')
  const [pseudonyme, setPseudonyme] = useState('')
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [consentement, setConsentement] = useState(false)

  const [pays, setPays] = useState<Lieu[]>([])
  const [villes, setVilles] = useState<Lieu[]>([])
  const [quartiers, setQuartiers] = useState<Lieu[]>([])
  const [paysId, setPaysId] = useState('')
  const [villeId, setVilleId] = useState('')
  const [quartierId, setQuartierId] = useState('')

  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    chargerLieux('pays')
      .then(setPays)
      .catch(() => setErreur('Impossible de charger les pays.'))
  }, [])

  function choisirPays(valeur: string) {
    setPaysId(valeur)
    setVilleId('')
    setQuartierId('')
    setVilles([])
    setQuartiers([])
    if (valeur) {
      chargerLieux('ville', Number(valeur))
        .then(setVilles)
        .catch(() => setErreur('Impossible de charger les villes.'))
    }
  }

  function choisirVille(valeur: string) {
    setVilleId(valeur)
    setQuartierId('')
    setQuartiers([])
    if (valeur) {
      chargerLieux('quartier', Number(valeur))
        .then(setQuartiers)
        .catch(() => setErreur('Impossible de charger les quartiers.'))
    }
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErreur('')
    if (!role) {
      setErreur('Choisissez votre rôle.')
      return
    }
    if (!consentement) {
      setErreur('Vous devez accepter le traitement de vos données.')
      return
    }
    setChargement(true)
    try {
      await register({
        pseudonyme,
        email,
        password: motDePasse,
        role,
        consentement,
        langue: 'fr',
        pays_id: Number(paysId),
        ville_id: Number(villeId),
        quartier_id: Number(quartierId),
      })
      // Intervenant : verification OTP d'abord, puis attente de validation admin.
      // Client : compte valide immediatement.
      navigate(role === 'intervenant' ? '/verification-otp' : '/')
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Impossible de joindre le serveur.')
    } finally {
      setChargement(false)
    }
  }

  const classeChamp = 'w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-vert disabled:bg-gray-100'

  return (
    <div className="min-h-screen bg-beige flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm">
        <h1 className="text-2xl font-bold text-vert mb-2">Créer un compte</h1>
        <p className="text-gray-500 mb-6">Rejoignez Relais Diaspora.</p>

        <form className="space-y-4" onSubmit={envoyer}>
          <div>
            <label className="block text-sm font-medium mb-2">Votre rôle</label>
            <select
              required
              value={role}
              onChange={(e) => setRole(e.target.value as 'client' | 'intervenant' | '')}
              className={classeChamp}
            >
              <option value="">Choisir un rôle</option>
              <option value="client">Client diaspora</option>
              <option value="intervenant">Intervenant</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Pseudonyme public</label>
            <input
              type="text"
              required
              value={pseudonyme}
              onChange={(e) => setPseudonyme(e.target.value)}
              placeholder="Votre pseudonyme"
              className={classeChamp}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Adresse e-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Votre adresse e-mail"
              className={classeChamp}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Mot de passe</label>
            <input
              type="password"
              required
              minLength={8}
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="Créer un mot de passe"
              className={classeChamp}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Pays</label>
            <select
              required
              value={paysId}
              onChange={(e) => choisirPays(e.target.value)}
              className={classeChamp}
            >
              <option value="">Choisir un pays</option>
              {pays.map((p) => (
                <option key={p.id} value={p.id}>{p.nom}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Ville</label>
            <select
              required
              disabled={!paysId}
              value={villeId}
              onChange={(e) => choisirVille(e.target.value)}
              className={classeChamp}
            >
              <option value="">Choisir une ville</option>
              {villes.map((v) => (
                <option key={v.id} value={v.id}>{v.nom}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Quartier</label>
            <select
              required
              disabled={!villeId}
              value={quartierId}
              onChange={(e) => setQuartierId(e.target.value)}
              className={classeChamp}
            >
              <option value="">Choisir un quartier</option>
              {quartiers.map((q) => (
                <option key={q.id} value={q.id}>{q.nom}</option>
              ))}
            </select>
          </div>

          <label className="flex items-start gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={consentement}
              onChange={(e) => setConsentement(e.target.checked)}
              className="mt-1"
            />
            J'accepte le traitement de mes données personnelles.
          </label>

          {erreur && (
            <p role="alert" className="text-sm text-red-700">{erreur}</p>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-60"
          >
            {chargement ? 'Création…' : 'Créer mon compte'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Déjà un compte ?{' '}
          <Link to="/connexion" className="text-vert font-bold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Inscription