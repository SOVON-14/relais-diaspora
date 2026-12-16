import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import Layout from '../../components/Layout'
import { Badge } from '../../components/ui/Badge'
import Icone from '../../components/Icone'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { chargerMission, ajouterEtape, deposerCodeRemise, deposerAvis } from '../../api/missions'
import type { DetailMission, TypeEtape } from '../../api/missions'
import { ErreurApi } from '../../api/client'
import Reveal from '../../components/Reveal'

const TYPES_ETAPE: { valeur: TypeEtape; label: string }[] = [
  { valeur: 'depart', label: 'Départ' },
  { valeur: 'etape', label: 'Étape' },
  { valeur: 'preuve', label: 'Preuve' },
  { valeur: 'compte_rendu', label: 'Compte rendu' },
  { valeur: 'litige', label: 'Litige' },
]

export default function DetailMission() {
  const { id } = useParams()
  const { utilisateur } = useUtilisateur()
  const [detail, setDetail] = useState<DetailMission | null>(null)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(true)

  const [typeEtape, setTypeEtape] = useState<TypeEtape>('etape')
  const [commentaire, setCommentaire] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [codeRemise, setCodeRemise] = useState('')
  const [note, setNote] = useState(5)
  const [avisTexte, setAvisTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function recharger() {
    if (!id) return
    chargerMission(Number(id))
      .then(setDetail)
      .catch((e) => setErreur(e instanceof ErreurApi ? e.message : 'Mission introuvable.'))
      .finally(() => setChargement(false))
  }

  useEffect(() => {
    if (utilisateur) recharger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, utilisateur])

  if (chargement) return <Layout><p className="text-vert">Chargement…</p></Layout>
  if (!detail) return <Layout><p className="text-red-600">{erreur || 'Mission introuvable.'}</p></Layout>

  const { mission, steps, payment, review } = detail
  const estIntervenant = mission.intervenant_id === utilisateur?.id
  const estClient = mission.client_id === utilisateur?.id
  const autre = estIntervenant ? mission.client : mission.intervenant

  async function ajouterStep(event: FormEvent) {
    event.preventDefault()
    if (!mission) return
    setEnvoi(true)
    try {
      const position = steps.reduce((mx, s) => Math.max(mx, s.position), -1) + 1
      await ajouterEtape(mission.id, {
        type: typeEtape,
        commentaire: commentaire.trim() || undefined,
        position,
        photo: photo ?? undefined,
      })
      setCommentaire(''); setPhoto(null)
      if (fileRef.current) fileRef.current.value = ''
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Étape refusée.')
    } finally {
      setEnvoi(false)
    }
  }

  async function deposerRemise(event: FormEvent) {
    event.preventDefault()
    setEnvoi(true)
    try {
      await deposerCodeRemise(mission.id, codeRemise)
      setCodeRemise('')
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Code invalide.')
    } finally {
      setEnvoi(false)
    }
  }

  async function envoyerAvis(event: FormEvent) {
    event.preventDefault()
    setEnvoi(true)
    try {
      await deposerAvis(mission.id, { note, commentaire: avisTexte.trim() || undefined })
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Avis refusé.')
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Layout>
      <div className="bg-white rounded-2xl p-4 shadow-sm card-hover">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-vert">{mission.request?.titre ?? 'Mission'}</h1>
            <p className="text-sm text-gray-500">avec {autre?.pseudonyme ?? '—'}</p>
          </div>
          <Badge type="mission" valeur={mission.statut} />
        </div>
        <div className="flex gap-2 mt-4">
          <Link to={`/missions/${mission.id}/chat`} className="flex-1 text-center bg-beige rounded-xl py-2 text-sm font-semibold inline-flex items-center justify-center gap-2">
            <Icone nom="chat" className="w-4 h-4" /> Chat
          </Link>
          <Link to={`/missions/${mission.id}/appel`} className="flex-1 text-center bg-beige rounded-xl py-2 text-sm font-semibold inline-flex items-center justify-center gap-2">
            <Icone nom="appel" className="w-4 h-4" /> Appeler
          </Link>
        </div>
      </div>

      <Reveal delai={0}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover">
        <h2 className="font-bold text-vert mb-3">Frise des événements</h2>
        {steps.length === 0 && <p className="text-sm text-gray-400">Aucune étape pour l’instant.</p>}
        <ol className="flex flex-col gap-3">
          {steps.map((s) => (
            <li key={s.id} className="flex gap-3">
              <span className="mt-1 h-2.5 w-2.5 rounded-full bg-vert shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold capitalize">{s.type.replace('_', ' ')}</p>
                {s.commentaire && <p className="text-sm text-gray-600">{s.commentaire}</p>}
                <p className="text-xs text-gray-400">{new Date(s.created_at).toLocaleString('fr-FR')}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
</Reveal>

      {payment && (
        <Reveal delai={80}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover">
          <h2 className="font-bold text-vert mb-2">Paiement</h2>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Montant</span>
            <span className="font-semibold">{payment.montant.toLocaleString('fr-FR')} FCFA</span>
          </div>
          <div className="flex justify-between items-center mt-1 text-sm">
            <span className="text-gray-500">Statut</span>
            <Badge type="paiement" valeur={payment.statut} />
          </div>
          {estClient && payment.statut === 'sequestre' && (
            <Link
              to={`/missions/${mission.id}/paiement`}
              className="block text-center mt-3 bg-vert text-white rounded-xl py-2 text-sm font-bold btn-press"
            >
              Confirmer la remise
            </Link>
          )}
        </section>
</Reveal>
      )}

      {estIntervenant && ['en_cours', 'livree'].includes(mission.statut) && (
        <form onSubmit={ajouterStep} className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3">
          <h2 className="font-bold text-vert">Ajouter une étape</h2>
          <select
            value={typeEtape}
            onChange={(e) => setTypeEtape(e.target.value as TypeEtape)}
            className="bg-beige rounded-xl px-3 py-2 border border-bordure"
          >
            {TYPES_ETAPE.map((t) => <option key={t.valeur} value={t.valeur}>{t.label}</option>)}
          </select>
          <input
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            placeholder="Commentaire…"
            className="bg-beige rounded-xl px-3 py-2 border border-bordure"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
          <button type="submit" disabled={envoi} className="bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-50 btn-press">
            {envoi ? 'Envoi…' : 'Enregistrer'}
          </button>
        </form>
      )}

      {estIntervenant && mission.statut === 'en_cours' && (
        <form onSubmit={deposerRemise} className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3">
          <h2 className="font-bold text-vert">Code de remise</h2>
          <p className="text-sm text-gray-500">
            Déposez le code à 6 chiffres que le client vous communiquera à la fin de la mission.
          </p>
          <input
            required pattern="[0-9]{6}" maxLength={6} inputMode="numeric"
            value={codeRemise}
            onChange={(e) => setCodeRemise(e.target.value.replace(/\D/g, ''))}
            placeholder="••••••"
            className="bg-beige rounded-xl px-3 py-3 border border-bordure text-center text-lg tracking-[0.5em]"
          />
          <button type="submit" disabled={envoi} className="bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-50 btn-press">
            Déposer le code
          </button>
        </form>
      )}

      {estClient && !review && mission.statut === 'confirmee' && (
        <form onSubmit={envoyerAvis} className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3">
          <h2 className="font-bold text-vert">Votre avis</h2>
          <div className="flex gap-1 text-2xl" role="radiogroup" aria-label="Note">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n} type="button" role="radio" aria-checked={note === n}
                onClick={() => setNote(n)}
                aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                className={n <= note ? 'text-dore' : 'text-gray-300'}
              >
                <Icone nom="etoile" plein className="w-6 h-6" />
              </button>
            ))}
          </div>
          <textarea
            rows={3} value={avisTexte}
            onChange={(e) => setAvisTexte(e.target.value)}
            placeholder="Partagez votre expérience…"
            className="bg-beige rounded-xl px-3 py-2 border border-bordure"
          />
          <button type="submit" disabled={envoi} className="bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-50 btn-press">
            Envoyer l'avis
          </button>
        </form>
      )}

      {review && (
        <Reveal delai={160}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover">
          <h2 className="font-bold text-vert mb-1">Avis déposé</h2>
          <div className="flex gap-0.5 text-dore text-lg" aria-label={`Note : ${review.note} sur 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Icone key={n} nom="etoile" plein className={`w-4 h-4 ${n <= review.note ? '' : 'text-gray-300'}`} />
            ))}
          </div>
          {review.commentaire && <p className="text-sm">{review.commentaire}</p>}
        </section>
</Reveal>
      )}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
    </Layout>
  )
}
