import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import Icone from '../../components/Icone'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { logout } from '../../api/auth'
import { chargerDocuments, envoyerDocument } from '../../api/documents'
import type { Document } from '../../api/documents'
import { ErreurApi } from '../../api/client'
import Reveal from '../../components/Reveal'

const TYPES_DOC = [
  { valeur: 'cni', label: 'Pièce d’identité (CNI)' },
  { valeur: 'justificatif', label: 'Justificatif' },
  { valeur: 'autre', label: 'Autre document' },
] as const

export default function Profil() {
  const { utilisateur } = useUtilisateur()
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<Document[]>([])
  const [typeDoc, setTypeDoc] = useState<(typeof TYPES_DOC)[number]['valeur']>('cni')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  function rechargerDocs() {
    if (!utilisateur) return
    chargerDocuments().then(setDocuments).catch(() => {})
  }

  useEffect(rechargerDocs, [utilisateur])

  async function televerser(e: ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0]
    if (!fichier) return
    setEnvoi(true)
    setErreur('')
    try {
      await envoyerDocument(fichier, typeDoc)
      rechargerDocs()
    } catch (err) {
      setErreur(err instanceof ErreurApi ? err.message : 'Envoi impossible.')
    } finally {
      setEnvoi(false)
      e.target.value = ''
    }
  }

  async function deconnecter() {
    await logout()
    navigate('/connexion')
  }

  return (
    <Layout>
      <h1 className="text-xl font-bold text-vert">Profil</h1>

      <Reveal delai={0}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover">
        <div className="flex items-center gap-3">
          <span className="h-12 w-12 rounded-full bg-vert text-white flex items-center justify-center text-xl font-bold" aria-hidden="true">
            {utilisateur?.pseudonyme?.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-bold">{utilisateur?.pseudonyme}</p>
            <p className="text-sm text-gray-500 capitalize">
              {utilisateur?.role} · {utilisateur?.statut}
            </p>
          </div>
        </div>
      </section>
</Reveal>

      {utilisateur?.role === 'intervenant' && (
        <Reveal delai={80}>
<section className="bg-white rounded-2xl p-4 shadow-sm card-hover flex flex-col gap-3">
          <h2 className="font-bold text-vert">Mes documents</h2>
          {documents.length > 0 && (
            <ul className="text-sm flex flex-col gap-1">
              {documents.map((d) => (
                <li key={d.id} className="flex justify-between">
                  <span className="capitalize">{d.type}</span>
                  <span className="text-gray-400">{d.statut}</span>
                </li>
              ))}
            </ul>
          )}
          <select
            value={typeDoc}
            onChange={(e) => setTypeDoc(e.target.value as typeof typeDoc)}
            className="bg-beige rounded-xl px-3 py-2 border border-bordure"
          >
            {TYPES_DOC.map((t) => <option key={t.valeur} value={t.valeur}>{t.label}</option>)}
          </select>
          <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={televerser} disabled={envoi} />
          {envoi && <p className="text-sm text-gray-500">Envoi…</p>}
        </section>
</Reveal>
      )}

      {['responsable', 'admin'].includes(utilisateur?.role ?? '') && (
        <Link to="/admin" className="block bg-vert text-white text-center font-bold py-3 rounded-2xl btn-press">
          <span className="inline-flex items-center justify-center gap-2"><Icone nom="reglages" className="w-4 h-4" /> Back-office</span>
        </Link>
      )}

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <button onClick={deconnecter} className="bg-white border border-red-200 text-red-600 font-semibold py-3 rounded-2xl">
        Se déconnecter
      </button>
    </Layout>
  )
}
