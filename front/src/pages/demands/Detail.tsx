import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Layout from '../../components/Layout'
import { Badge, BadgeType } from '../../components/ui/Badge'
import Icone from '../../components/Icone'
import { fmtMontant, tempsRelatif } from '../../lib/format'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { chargerDemande } from '../../api/demandes'
import type { Demande, Offre } from '../../api/demandes'
import { accepterOffre, proposerOffre, retirerOffre } from '../../api/offres'
import { ErreurApi } from '../../api/client'
import Reveal from '../../components/Reveal'

export default function DetailDemande() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { utilisateur } = useUtilisateur()
  const [demande, setDemande] = useState<Demande | null>(null)
  const [offres, setOffres] = useState<Offre[]>([])
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(true)

  const [prix, setPrix] = useState('')
  const [delai, setDelai] = useState('')
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)

  function recharger() {
    if (!id) return
    chargerDemande(Number(id))
      .then((d) => {
        setDemande(d.request)
        setOffres(d.offers)
      })
      .catch((e) => setErreur(e instanceof ErreurApi ? e.message : 'Demande introuvable.'))
      .finally(() => setChargement(false))
  }

  useEffect(() => {
    if (utilisateur) recharger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, utilisateur])

  const estClient = demande?.client_id === utilisateur?.id
  const estIntervenantValide = utilisateur?.role === 'intervenant' && utilisateur.statut === 'valide'
  const peutProposer = estIntervenantValide && demande?.statut === 'publiee' && !estClient

  async function accepter(offer: Offre) {
    try {
      const res = await accepterOffre(offer.id)
      navigate(`/missions/${res.mission.id}`)
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Impossible d’accepter cette offre.')
    }
  }

  async function retirer(offer: Offre) {
    try {
      await retirerOffre(offer.id)
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Action impossible.')
    }
  }

  async function proposer(event: FormEvent) {
    event.preventDefault()
    if (!demande) return
    setEnvoi(true)
    setErreur('')
    try {
      await proposerOffre(demande.id, {
        prix: Number(prix),
        delai: delai.trim(),
        message: message.trim() || undefined,
      })
      setPrix(''); setDelai(''); setMessage('')
      recharger()
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Offre refusée par le serveur.')
    } finally {
      setEnvoi(false)
    }
  }

  if (chargement) {
    return <Layout><p className="text-vert">Chargement…</p></Layout>
  }
  if (!demande) {
    return <Layout><p className="text-red-600">{erreur || 'Demande introuvable.'}</p></Layout>
  }

  return (
    <Layout>
      <article className="bg-white rounded-2xl p-4 shadow-sm card-hover">
        <div className="flex gap-2 mb-2">
          <BadgeType type={demande.type} />
          <Badge type="demande" valeur={demande.statut} />
          <span className="text-xs text-gray-400 ml-auto">{tempsRelatif(demande.created_at)}</span>
        </div>
        <h1 className="text-lg font-bold text-vert">{demande.titre}</h1>
        {demande.description && <p className="text-sm mt-1">{demande.description}</p>}
        <dl className="grid grid-cols-2 gap-2 mt-3 text-sm">
          {demande.lieu && <div><dt className="text-gray-400">Lieu</dt><dd>{demande.lieu}</dd></div>}
          {demande.budget_plafond && (
            <div><dt className="text-gray-400">Budget</dt><dd className="font-semibold">≤ {fmtMontant(demande.budget_plafond)}</dd></div>
          )}
          {demande.delai_souhaite && <div><dt className="text-gray-400">Délai</dt><dd>{demande.delai_souhaite}</dd></div>}
          {demande.details?.categorie && <div><dt className="text-gray-400">Catégorie</dt><dd>{demande.details.categorie}</dd></div>}
        </dl>
      </article>

      <Reveal delai={0}>
<section>
        <h2 className="font-bold text-vert mb-2">Offres ({offres.length})</h2>
        {offres.length === 0 && (
          <p className="text-sm text-gray-400 bg-white rounded-2xl p-4">Aucune offre pour le moment.</p>
        )}
        <div className="flex flex-col gap-3">
          {offres.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl p-4 shadow-sm card-hover">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{o.intervenant?.pseudonyme ?? 'Intervenant'}</p>
                <Badge type="demande" valeur={o.statut === 'acceptee' ? 'confirmee' : o.statut === 'proposee' ? 'publiee' : 'annulee'} />
              </div>
              <p className="text-lg font-bold text-vert mt-1">{fmtMontant(o.prix)}</p>
              {o.delai && <p className="text-sm text-gray-500">Délai : {o.delai}</p>}
              {o.message && <p className="text-sm mt-2 bg-beige rounded-xl p-3">« {o.message} »</p>}
              <div className="flex gap-2 mt-3">
                {estClient && o.statut === 'proposee' && (
                  <button
                    onClick={() => accepter(o)}
                    className="w-full bg-vert text-white rounded-xl py-2 text-sm font-bold btn-press"
                  >
                    Accepter cette offre
                  </button>
                )}
                {!estClient && o.intervenant_id === utilisateur?.id && o.statut === 'proposee' && (
                  <button
                    onClick={() => retirer(o)}
                    className="flex-1 bg-white border border-bordure rounded-xl py-2 text-sm font-semibold"
                  >
                    Retirer mon offre
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
</Reveal>

      {peutProposer && (
        <form onSubmit={proposer} className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3">
          <h2 className="font-bold text-vert">Faire une offre</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Prix (FCFA)</span>
              <input
                required type="number" min="1"
                max={demande.budget_plafond ?? undefined}
                value={prix}
                onChange={(e) => setPrix(e.target.value)}
                className="bg-beige rounded-xl px-3 py-2 border border-bordure"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Délai</span>
              <input
                required value={delai}
                onChange={(e) => setDelai(e.target.value)}
                placeholder="ex. 1 journée"
                className="bg-beige rounded-xl px-3 py-2 border border-bordure"
              />
            </label>
          </div>
          {demande.budget_plafond && prix && Number(prix) > demande.budget_plafond && (
            <p className="text-sm text-red-600">
              Le prix ne peut pas dépasser le budget fixé par le client (≤ {fmtMontant(demande.budget_plafond)}).
            </p>
          )}
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Message (optionnel)</span>
            <textarea
              rows={2} value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="bg-beige rounded-xl px-3 py-2 border border-bordure"
            />
          </label>
          <button
            type="submit"
            disabled={envoi || Boolean(demande.budget_plafond && prix && Number(prix) > demande.budget_plafond)}
            className="bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-50 btn-press"
          >
            {envoi ? 'Envoi…' : "Envoyer l'offre"}
          </button>
        </form>
      )}

      {utilisateur?.role === 'intervenant' && utilisateur.statut === 'en_attente' && peutProposer === false && demande.statut === 'publiee' && (
        <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-3">
          Votre compte est en attente de validation — vous ne pouvez pas encore proposer d'offres.
        </p>
      )}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <p className="text-xs text-gray-400 text-center">
        <Icone nom="cadenas" className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" /> Les coordonnées ne sont jamais échangées — le chat est modéré automatiquement.
      </p>
    </Layout>
  )
}
