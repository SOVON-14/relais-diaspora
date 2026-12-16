import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import Layout from '../../components/Layout'
import { Badge } from '../../components/ui/Badge'
import Icone from '../../components/Icone'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { chargerMission } from '../../api/missions'
import type { DetailMission } from '../../api/missions'
import { confirmerReception, confirmerVersement, ouvrirLitige } from '../../api/paiements'
import { ErreurApi } from '../../api/client'
import Reveal from '../../components/Reveal'

export default function Paiement() {
  const { id } = useParams()
  const { utilisateur } = useUtilisateur()
  const [detail, setDetail] = useState<DetailMission | null>(null)
  const [code, setCode] = useState('')
  const [motif, setMotif] = useState('')
  const [ouvertLitige, setOuvertLitige] = useState(false)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(true)
  const [envoi, setEnvoi] = useState(false)
  const finRef = useRef<HTMLDivElement>(null)

  function recharger() {
    if (!id) return
    chargerMission(Number(id))
      .then(setDetail)
      .catch(() => setErreur('Paiement introuvable.'))
      .finally(() => setChargement(false))
  }

  useEffect(() => {
    if (utilisateur) recharger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, utilisateur])

  if (chargement) return <Layout><p className="text-vert">Chargement…</p></Layout>
  if (!detail?.payment || !detail.mission) {
    return <Layout><p className="text-gray-500">Aucun paiement pour cette mission.</p></Layout>
  }

  const { mission, payment } = detail
  const estClient = mission.client_id === utilisateur?.id
  const estIntervenant = mission.intervenant_id === utilisateur?.id

  async function confirmer() {
    setEnvoi(true)
    setErreur('')
    try {
      await confirmerReception(payment.id, code)
      setCode('')
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Code invalide.')
    } finally {
      setEnvoi(false)
    }
  }

  async function verser() {
    setEnvoi(true)
    try {
      await confirmerVersement(payment.id)
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Action impossible.')
    } finally {
      setEnvoi(false)
    }
  }

  async function litige() {
    if (!motif.trim()) return
    setEnvoi(true)
    try {
      await ouvrirLitige(payment.id, motif.trim())
      setOuvertLitige(false)
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Litige refusé.')
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Layout>
      <h1 className="text-xl font-bold text-vert">Paiement</h1>

      <Reveal delai={0}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-500">Mission</span>
          <span className="font-semibold">{mission.request?.titre ?? '—'}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-500">Montant</span>
          <span className="text-lg font-bold text-vert">{payment.montant.toLocaleString('fr-FR')} FCFA</span>
        </div>
        <div className="flex justify-between items-center mt-1">
          <span className="text-gray-500">Statut</span>
          <Badge type="paiement" valeur={payment.statut} />
        </div>
      </section>
</Reveal>

      <Reveal delai={80}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover text-sm flex flex-col gap-2">
        <h2 className="font-bold text-vert">Déroulement</h2>
        <p>1. Le client paie — les fonds sont <strong>séquestrés</strong>.</p>
        <p>2. L'intervenant travaille — chaque étape est tracée.</p>
        <p>3. Remise — code à usage unique.</p>
        <p>4. Double confirmation — réception client puis versement.</p>
        <p>5. Clôture — versement finalisé.</p>
      </section>
</Reveal>

      {estClient && payment.statut === 'sequestre' && (
        <form
          onSubmit={(e) => { e.preventDefault(); confirmer() }}
          className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3"
        >
          <h2 className="font-bold text-vert">Confirmer la remise</h2>
          <p className="text-sm text-gray-500">
            Saisissez le code à 6 chiffres communiqué par l'intervenant à la fin de la mission.
          </p>
          <input
            required pattern="[0-9]{6}" maxLength={6} inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="••••••"
            className="bg-beige rounded-xl px-3 py-3 border border-bordure text-center text-lg tracking-[0.5em]"
          />
          <button type="submit" disabled={envoi || code.length !== 6} className="bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-50 btn-press">
            Confirmer la réception
          </button>
        </form>
      )}

      {estIntervenant && payment.statut === 'attente_confirmation' && (
        <button
          onClick={verser} disabled={envoi}
          className="bg-vert text-white font-bold py-3 rounded-2xl disabled:opacity-50 btn-press"
        >
          Confirmer le versement
        </button>
      )}

      {['sequestre', 'attente_confirmation'].includes(payment.statut) && !ouvertLitige && (
        <button
          onClick={() => setOuvertLitige(true)}
          className="bg-white border border-red-200 text-red-600 font-semibold py-3 rounded-2xl"
        >
          <span className="inline-flex items-center justify-center gap-2"><Icone nom="litige" className="w-4 h-4" /> Ouvrir un litige</span>
        </button>
      )}

      {ouvertLitige && (
        <div className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3">
          <h2 className="font-bold text-red-600">Motif du litige</h2>
          <textarea
            rows={4} value={motif}
            onChange={(e) => setMotif(e.target.value)}
            placeholder="Expliquez la situation…"
            className="bg-beige rounded-xl px-3 py-2 border border-bordure"
          />
          <div className="flex gap-2">
            <button onClick={() => setOuvertLitige(false)} className="flex-1 bg-white border border-bordure rounded-xl py-2 font-semibold">
              Annuler
            </button>
            <button onClick={litige} disabled={envoi || !motif.trim()} className="flex-1 bg-red-600 text-white rounded-xl py-2 font-bold disabled:opacity-50">
              Soumettre
            </button>
          </div>
        </div>
      )}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
      <div ref={finRef} />
      <p className="text-xs text-gray-400 text-center">Paiement simulé — aucun argent réel n'est débité.</p>
    </Layout>
  )
}
