import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Layout from '../components/Layout'
import Reveal from '../components/Reveal'
import { Badge, BadgeType } from '../components/ui/Badge'
import { fmtMontant, tempsRelatif } from '../lib/format'
import { useUtilisateur } from '../hooks/useUtilisateur'
import { chargerDemandes } from '../api/demandes'
import type { Demande } from '../api/demandes'
import { chargerMissions } from '../api/missions'
import type { Mission } from '../api/missions'

function CarteDemande({ demande }: { demande: Demande }) {
  return (
    <Link
      to={`/demandes/${demande.id}`}
      className="block bg-white rounded-2xl p-4 shadow-sm"
    >
      <div className="flex gap-2 mb-1">
        <BadgeType type={demande.type} />
        <Badge type="demande" valeur={demande.statut} />
      </div>
      <h3 className="font-bold text-vert">{demande.titre}</h3>
      {demande.description && (
        <p className="text-sm text-gray-500 line-clamp-2">{demande.description}</p>
      )}
      <div className="flex justify-between mt-2 text-sm">
        <span className="font-semibold">{fmtMontant(demande.budget_plafond)}</span>
        <span className="text-gray-400">{tempsRelatif(demande.created_at)}</span>
      </div>
    </Link>
  )
}

export default function Accueil() {
  const { utilisateur } = useUtilisateur()
  const [demandes, setDemandes] = useState<Demande[]>([])
  const [missions, setMissions] = useState<Mission[]>([])
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!utilisateur) return
    chargerDemandes({ per_page: 20 })
      .then((r) => setDemandes(r.data.filter((d) => d.statut !== 'brouillon')))
      .catch(() => setErreur('Impossible de charger les demandes.'))
    chargerMissions({ per_page: 10 })
      .then((r) => setMissions(r.data))
      .catch(() => {})
  }, [utilisateur])

  const missionsActives = missions.filter((m) => ['attribuee', 'en_cours', 'livree'].includes(m.statut))
  const explorer = utilisateur?.role === 'intervenant'
    ? demandes.filter((d) => d.statut === 'publiee' && d.client_id !== utilisateur.id)
    : []
  const mesDemandes = demandes.filter((d) =>
    utilisateur?.role === 'intervenant' ? d.client_id === utilisateur.id : true,
  )

  return (
    <Layout>
      <div>
        <h1 className="text-xl font-bold text-vert">
          Bonjour {utilisateur?.pseudonyme}
        </h1>
        {missionsActives.length > 0 && (
          <p className="text-sm text-gray-500">
            {missionsActives.length} mission{missionsActives.length > 1 ? 's' : ''} en cours
          </p>
        )}
      </div>

      {utilisateur?.statut === 'en_attente' && (
        <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-3">
          Votre compte intervenant est en attente de validation par l'équipe
          Relais Diaspora. Vous pourrez proposer des offres une fois validé.
        </p>
      )}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      {utilisateur?.role === 'client' && (
        <Link
          to="/demandes/nouvelle"
          className="block text-center bg-vert text-white font-bold py-3 rounded-xl btn-press"
        >
          + Publier une demande
        </Link>
      )}

      {missionsActives.length > 0 && (
        <Reveal delai={0}>
<section>
          <h2 className="font-bold text-vert mb-2">Mes missions</h2>
          <div className="flex flex-col gap-2">
            {missionsActives.map((m) => (
              <Link
                key={m.id}
                to={`/missions/${m.id}`}
                className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold">{m.request?.titre ?? 'Mission'}</p>
                  <p className="text-sm text-gray-500">
                    avec {m.intervenant_id === utilisateur?.id ? m.client?.pseudonyme : m.intervenant?.pseudonyme}
                  </p>
                </div>
                <Badge type="mission" valeur={m.statut} />
              </Link>
            ))}
          </div>
        </section>
</Reveal>
      )}

      {utilisateur?.role === 'client' && (
        <Reveal delai={80}>
<section>
          <h2 className="font-bold text-vert mb-2">Mes demandes</h2>
          {mesDemandes.length === 0 ? (
            <p className="text-sm text-gray-400">Aucune demande pour le moment.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {mesDemandes.map((d) => <CarteDemande key={d.id} demande={d} />)}
            </div>
          )}
        </section>
</Reveal>
      )}

      {explorer.length > 0 && (
        <Reveal delai={160}>
<section>
          <h2 className="font-bold text-vert mb-2">Explorer les demandes</h2>
          <div className="flex flex-col gap-2">
            {explorer.map((d) => <CarteDemande key={d.id} demande={d} />)}
          </div>
        </section>
</Reveal>
      )}
    </Layout>
  )
}
