import { useCallback, useEffect, useState } from 'react'
import AdminLayout from './AdminLayout'
import { chargerLitiges, trancherLitige } from '../../api/admin'
import type { Paiement } from '../../api/missions'
import { fmtMontant } from '../../lib/format'
import { ErreurApi } from '../../api/client'

export default function AdminLitiges() {
  const [litiges, setLitiges] = useState<Paiement[]>([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [action, setAction] = useState<number | null>(null)

  const recharger = useCallback(() => {
    chargerLitiges()
      .then((r) => setLitiges(r.data))
      .catch((e) => setErreur(e instanceof ErreurApi ? e.message : 'Chargement impossible.'))
      .finally(() => setChargement(false))
  }, [])

  useEffect(recharger, [recharger])

  async function trancher(paiement: Paiement, decision: 'versement' | 'remboursement') {
    const motif = window.prompt(
      decision === 'versement'
        ? 'Motif de la décision — versement à l’intervenant :'
        : 'Motif de la décision — remboursement au client :',
    )
    if (motif === null) return
    setAction(paiement.id)
    setErreur('')
    try {
      await trancherLitige(paiement.id, decision, motif || undefined)
      setLitiges((prev) => prev.filter((p) => p.id !== paiement.id))
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Décision impossible.')
    } finally {
      setAction(null)
    }
  }

  return (
    <AdminLayout>
      <h1 className="text-xl font-bold text-vert">Litiges de paiement</h1>
      <p className="text-sm text-gray-500">
        Fonds séquestrés gelés — la décision est définitive et tracée.
      </p>

      {chargement && <p className="text-vert">Chargement…</p>}
      {!chargement && litiges.length === 0 && (
        <p className="text-sm text-gray-400 bg-white rounded-2xl p-4">Aucun litige ouvert.</p>
      )}

      <div className="flex flex-col gap-3">
        {litiges.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl p-4 shadow-sm card-hover">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Litige #P-{p.id}</span>
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Ouvert</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Mission #{p.mission_id} · {fmtMontant(p.montant)} séquestrés
            </p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => trancher(p, 'versement')}
                disabled={action === p.id}
                className="flex-1 bg-vert text-white rounded-xl py-2 text-sm font-bold disabled:opacity-50 btn-press"
              >
                Verser à l'intervenant
              </button>
              <button
                onClick={() => trancher(p, 'remboursement')}
                disabled={action === p.id}
                className="flex-1 bg-white border border-bordure rounded-xl py-2 text-sm font-semibold disabled:opacity-50"
              >
                Rembourser le client
              </button>
            </div>
          </div>
        ))}
      </div>

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
    </AdminLayout>
  )
}
