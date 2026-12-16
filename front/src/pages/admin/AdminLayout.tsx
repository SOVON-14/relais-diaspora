import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import { useUtilisateur } from '../../hooks/useUtilisateur'

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { utilisateur, chargement } = useUtilisateur()

  if (chargement) {
    return <div className="min-h-screen bg-beige flex items-center justify-center text-vert">Chargement…</div>
  }
  if (!utilisateur || !['responsable', 'admin'].includes(utilisateur.role)) {
    return <Navigate to="/app" replace />
  }
  return <Layout>{children}</Layout>
}
