import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { verifierOtp } from '../../api/auth'
import { ErreurApi } from '../../api/client'
import Reveal from '../../components/Reveal'

function VerificationOTP() {
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)
  const navigate = useNavigate()

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErreur('')
    setChargement(true)
    try {
      await verifierOtp(code)
      navigate('/app')
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Impossible de joindre le serveur.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <div className="min-h-screen bg-beige flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm">
        <Reveal>

        <h1 className="text-2xl font-bold text-vert mb-2">
          Vérification de votre compte
        </h1>

        <p className="text-gray-500 mb-6">
          Entrez le code de vérification reçu par e-mail.
        </p>

        <form className="space-y-5" onSubmit={envoyer}>

          <div>
            <label className="block text-sm font-medium mb-2">
              Code OTP
            </label>

            <input
              type="text"
              required
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="Entrez les 6 chiffres"
              className="w-full border rounded-xl p-3 text-center tracking-widest text-xl"
            />
          </div>

          {erreur && (
            <p role="alert" className="text-sm text-red-700">{erreur}</p>
          )}

          <button
            type="submit"
            disabled={chargement || code.length !== 6}
            className="w-full bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-60 btn-press"
          >
            {chargement ? 'Vérification…' : 'Vérifier mon code'}
          </button>

        </form>
      </Reveal>
      </div>
    </div>
  )
}

export default VerificationOTP
