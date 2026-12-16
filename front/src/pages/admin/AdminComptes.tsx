import { useCallback, useEffect, useState } from 'react'
import AdminLayout from './AdminLayout'
import { comptesEnAttente, validerCompte } from '../../api/admin'
import type { Utilisateur } from '../../api/auth'
import { ErreurApi } from '../../api/client'

export default function AdminComptes() {
  const [comptes, setComptes] = useState<Utilisateur[]>([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [action, setAction] = useState<number | null>(null)

  const recharger = useCallback(() => {
    comptesEnAttente()
      .then((r) => setComptes(r.data))
      .catch((e) => setErreur(e instanceof ErreurApi ? e.message : 'Chargement impossible.'))
      .finally(() => setChargement(false))
  }, [])

  useEffect(recharger, [recharger])

  async function decider(user: Utilisateur, decision: 'valide' | 'rejete') {
    let motif: string | undefined
    if (decision === 'rejete') {
      motif = window.prompt('Motif du rejet (optionnel) :') ?? undefined
      if (motif === null) return
    }
    setAction(user.id)
    setErreur('')
    try {
      await validerCompte(user.id, decision, motif)
      setComptes((prev) => prev.filter((u) => u.id !== user.id))
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Action impossible.')
    } finally {
      setAction(null)
    }
  }

  return (
    <AdminLayout>
      <h1 className="text-xl font-bold text-vert">Comptes intervenants</h1>
      <p className="text-sm text-gray-500">En attente de validation — la décision est tracée.</p>

      {chargement && <p className="text-vert">Chargement…</p>}
      {!chargement && comptes.length === 0 && (
        <p className="text-sm text-gray-400 bg-white rounded-2xl p-4">Aucun compte en attente.</p>
      )}

      <div className="flex flex-col gap-3">
        {comptes.map((u) => (
          <div key={u.id} className="bg-white rounded-2xl p-4 shadow-sm card-hover">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-full bg-vert/10 text-vert flex items-center justify-center font-bold" aria-hidden="true">
                {u.pseudonyme.charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="font-semibold">{u.pseudonyme}</p>
                <p className="text-sm text-gray-500">{u.email ?? '—'}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => decider(u, 'valide')}
                disabled={action === u.id}
                className="flex-1 bg-vert text-white rounded-xl py-2 text-sm font-bold disabled:opacity-50 btn-press"
              >
                Valider
              </button>
              <button
                onClick={() => decider(u, 'rejete')}
                disabled={action === u.id}
                className="flex-1 bg-white border border-red-200 text-red-600 rounded-xl py-2 text-sm font-semibold disabled:opacity-50"
              >
                Rejeter
              </button>
            </div>
          </div>
        ))}
      </div>

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
    </AdminLayout>
  )
}
