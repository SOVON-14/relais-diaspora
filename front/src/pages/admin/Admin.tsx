import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import { comptesEnAttente, chargerAlertes, chargerLitiges, metriquesDetecteur } from '../../api/admin'

export default function Admin() {
  const [comptes, setComptes] = useState<number | null>(null)
  const [alertes, setAlertes] = useState<number | null>(null)
  const [litiges, setLitiges] = useState<number | null>(null)
  const [metriques, setMetriques] = useState<{ rappel: number | null; corpus_size: number } | null>(null)

  useEffect(() => {
    comptesEnAttente().then((r) => setComptes(r.meta.total)).catch(() => setComptes(0))
    chargerAlertes().then((r) => setAlertes(r.data.filter((a) => a.statut !== 'traitee').length)).catch(() => setAlertes(0))
    chargerLitiges().then((r) => setLitiges(r.meta.total)).catch(() => setLitiges(0))
    metriquesDetecteur().then(setMetriques).catch(() => {})
  }, [])

  const kpis = [
    { label: 'Comptes en attente', valeur: comptes, vers: '/admin/comptes', couleur: 'text-amber-600' },
    { label: 'Alertes ouvertes', valeur: alertes, vers: '/admin/alertes', couleur: 'text-amber-600' },
    { label: 'Litiges ouverts', valeur: litiges, vers: '/admin/litiges', couleur: 'text-red-600' },
    {
      label: `Rappel détecteur (${metriques?.corpus_size ?? '—'} msgs)`,
      valeur: metriques?.rappel != null ? `${Math.round(metriques.rappel * 100)} %` : null,
      vers: null,
      couleur: 'text-emerald-700',
    },
  ]

  return (
    <AdminLayout>
      <h1 className="text-xl font-bold text-vert">Back-office</h1>

      <div className="grid grid-cols-2 gap-3">
        {kpis.map((k) => {
          const contenu = (
            <div className="bg-white rounded-2xl p-4 shadow-sm card-hover text-center">
              <div className={`text-2xl font-bold ${k.couleur}`}>{k.valeur ?? '…'}</div>
              <div className="text-xs text-gray-500 mt-1">{k.label}</div>
            </div>
          )
          return k.vers ? <Link key={k.label} to={k.vers}>{contenu}</Link> : <div key={k.label}>{contenu}</div>
        })}
      </div>

      <nav className="flex flex-col gap-2">
        {[
          { vers: '/admin/comptes', label: 'Validation des comptes intervenants' },
          { vers: '/admin/alertes', label: 'Alertes de modération' },
          { vers: '/admin/litiges', label: 'Litiges de paiement' },
        ].map((l) => (
          <Link
            key={l.vers}
            to={l.vers}
            className="bg-white rounded-2xl p-4 shadow-sm card-hover flex justify-between items-center font-semibold text-vert"
          >
            {l.label}
            <span aria-hidden="true">›</span>
          </Link>
        ))}
      </nav>
    </AdminLayout>
  )
}
