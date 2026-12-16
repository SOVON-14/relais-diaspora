import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Layout from '../../components/Layout'
import Reveal from '../../components/Reveal'
import { Badge } from '../../components/ui/Badge'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { chargerMissions } from '../../api/missions'
import type { Mission } from '../../api/missions'

export default function Missions() {
  const { utilisateur } = useUtilisateur()
  const [missions, setMissions] = useState<Mission[]>([])
  const [chargement, setChargement] = useState(true)

  useEffect(() => {
    if (!utilisateur) return
    chargerMissions({ per_page: 50 })
      .then((r) => setMissions(r.data))
      .catch(() => {})
      .finally(() => setChargement(false))
  }, [utilisateur])

  return (
    <Layout>
      <h1 className="text-xl font-bold text-vert">Mes missions</h1>

      {chargement && <p className="text-vert">Chargement…</p>}
      {!chargement && missions.length === 0 && (
        <p className="text-sm text-gray-400 bg-white rounded-2xl p-4">
          Aucune mission — elles apparaissent quand une offre est acceptée.
        </p>
      )}

      <Reveal>
      <div className="flex flex-col gap-3">
        {missions.map((m) => {
          const autre = m.intervenant_id === utilisateur?.id ? m.client : m.intervenant
          return (
            <Link
              key={m.id}
              to={`/missions/${m.id}`}
              className="bg-white rounded-2xl p-4 shadow-sm card-hover flex items-center justify-between"
            >
              <div>
                <p className="font-semibold">{m.request?.titre ?? 'Mission'}</p>
                <p className="text-sm text-gray-500">avec {autre?.pseudonyme ?? '—'}</p>
              </div>
              <Badge type="mission" valeur={m.statut} />
            </Link>
          )
        })}
      </div>
      </Reveal>
    </Layout>
  )
}
