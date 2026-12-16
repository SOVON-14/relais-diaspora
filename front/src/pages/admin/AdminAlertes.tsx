import { useCallback, useEffect, useState } from 'react'
import AdminLayout from './AdminLayout'
import { chargerAlertes, metriquesDetecteur, resoudreAlerte } from '../../api/admin'
import type { Alerte, MetriquesDetecteur } from '../../api/admin'
import { ErreurApi } from '../../api/client'

export default function AdminAlertes() {
  const [alertes, setAlertes] = useState<Alerte[]>([])
  const [metriques, setMetriques] = useState<MetriquesDetecteur | null>(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [action, setAction] = useState<number | null>(null)

  const recharger = useCallback(() => {
    chargerAlertes()
      .then((r) => setAlertes(r.data.filter((a) => a.statut !== 'traitee')))
      .catch((e) => setErreur(e instanceof ErreurApi ? e.message : 'Chargement impossible.'))
      .finally(() => setChargement(false))
    metriquesDetecteur().then(setMetriques).catch(() => {})
  }, [])

  useEffect(recharger, [recharger])

  async function traiter(alerte: Alerte, decision: string) {
    setAction(alerte.id)
    setErreur('')
    try {
      await resoudreAlerte(alerte.id, decision)
      setAlertes((prev) => prev.filter((a) => a.id !== alerte.id))
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Action impossible.')
    } finally {
      setAction(null)
    }
  }

  return (
    <AdminLayout>
      <h1 className="text-xl font-bold text-vert">Alertes de modération</h1>
      <p className="text-sm text-gray-500">
        Coordonnées détectées dans les messages — seuil de récidive : 3 → suspension automatique.
      </p>

      {metriques && (
        <div className="bg-white rounded-2xl p-4 shadow-sm card-hover text-sm flex flex-col gap-1">
          <p className="font-semibold text-vert">Performance du détecteur</p>
          <p>Rappel : {metriques.rappel != null ? `${Math.round(metriques.rappel * 100)} %` : '—'} · Précision : {metriques.precision != null ? `${Math.round(metriques.precision * 100)} %` : '—'}</p>
          <p className="text-gray-400">Corpus : {metriques.corpus_size} messages</p>
        </div>
      )}

      {chargement && <p className="text-vert">Chargement…</p>}
      {!chargement && alertes.length === 0 && (
        <p className="text-sm text-gray-400 bg-white rounded-2xl p-4">Aucune alerte ouverte.</p>
      )}

      <div className="flex flex-col gap-3">
        {alertes.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl p-4 shadow-sm card-hover">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Alerte #{a.id}</span>
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">{a.type}</span>
              {a.score != null && <span className="text-xs text-gray-400">score {a.score.toFixed(2)}</span>}
            </div>
            {a.extrait && (
              <p className="text-sm mt-2 bg-beige rounded-xl p-3">« {a.extrait} »</p>
            )}
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => traiter(a, 'avertissement')}
                disabled={action === a.id}
                className="flex-1 bg-white border border-bordure rounded-xl py-2 text-sm font-semibold disabled:opacity-50"
              >
                Avertir
              </button>
              <button
                onClick={() => traiter(a, 'ignoree')}
                disabled={action === a.id}
                className="flex-1 bg-vert text-white rounded-xl py-2 text-sm font-bold disabled:opacity-50 btn-press"
              >
                Ignorer
              </button>
            </div>
          </div>
        ))}
      </div>

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
    </AdminLayout>
  )
}
