import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Layout from '../../components/Layout'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { ErreurApi } from '../../api/client'
import { creerDemande } from '../../api/demandes'
import type { TypeDemande, DetailsDemande, Demande } from '../../api/demandes'
import Reveal from '../../components/Reveal'
import Icone from '../../components/Icone'
import type { NomIcone } from '../../components/Icone'
import { PAYS_VILLES } from '../../data/geo'

const TYPES: { valeur: TypeDemande; label: string; icon: NomIcone }[] = [
  { valeur: 'course', label: 'Course', icon: 'course' },
  { valeur: 'service', label: 'Service', icon: 'service' },
  { valeur: 'maison', label: 'Maison vide', icon: 'maison' },
  { valeur: 'construction', label: 'Construction', icon: 'construction' },
]

const CATEGORIES_SERVICE = ['menage', 'bricolage', 'informatique', 'garde_enfant', 'autre']

export default function NouvelleDemande() {
  const navigate = useNavigate()
  const { utilisateur } = useUtilisateur()
  const [type, setType] = useState<TypeDemande>('service')
  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [lieu, setLieu] = useState('')
  const [budget, setBudget] = useState('')
  const [delai, setDelai] = useState('')
  const [dateSouhaitee, setDateSouhaitee] = useState('')
  const [heureSouhaitee, setHeureSouhaitee] = useState('')
  const [categorie, setCategorie] = useState('menage')
  const [paysNom, setPaysNom] = useState('')
  const [ville, setVille] = useState('')
  const [quartierNom, setQuartierNom] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const villesDuPays = PAYS_VILLES.find(([nom]) => nom === paysNom)?.[1] ?? []

  function choisirPays(nom: string) {
    setPaysNom(nom)
    setVille('')
  }

  function details(): DetailsDemande {
    const geo: DetailsDemande = {}
    if (paysNom) geo.pays = paysNom
    if (ville) geo.ville = ville
    if (dateSouhaitee) geo.date_souhaitee = dateSouhaitee
    if (type === 'service') {
      return { ...geo, categorie }
    }
    return geo
  }

  async function envoyer(brouillon: boolean) {
    setErreur('')
    setChargement(true)
    try {
      const donnees = {
        type,
        titre: titre.trim(),
        description: description.trim() || undefined,
        lieu: lieu.trim() || undefined,
        budget_plafond: budget ? Number(budget) : undefined,
        delai_souhaite:
          [
            delai.trim(),
            dateSouhaitee
              ? `prévue le ${dateSouhaitee.split('-').reverse().join('/')} ${heureSouhaitee ? `à ${heureSouhaitee}` : ''}`.trim()
              : '',
          ]
            .filter(Boolean)
            .join(' — ') || undefined,
        quartier_nom: quartierNom.trim() || undefined,
        details: details(),
        brouillon,
        publier: !brouillon,
      }
      const demande: Demande = await creerDemande(donnees)
      if (brouillon) {
        navigate('/app')
      } else {
        navigate(`/demandes/${demande.id}`)
      }
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Impossible de publier la demande.')
    } finally {
      setChargement(false)
    }
  }

  async function soumettre(event: FormEvent) {
    event.preventDefault()
    await envoyer(false)
  }

  // Seul le role client peut publier une demande (regle backend : 403 sinon).
  if (utilisateur && utilisateur.role !== 'client') {
    return <Navigate to="/app" replace />
  }

  return (
    <Layout>
      <h1 className="text-xl font-bold text-vert">Nouvelle demande</h1>

      <Reveal>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Type de demande">
        {TYPES.map((t) => (
          <button
            key={t.valeur}
            type="button"
            role="radio"
            aria-checked={type === t.valeur}
            onClick={() => setType(t.valeur)}
            className={`bg-white rounded-2xl p-3 text-center shadow-sm border-2 ${
              type === t.valeur ? 'border-vert' : 'border-transparent'
            }`}
          >
            <Icone nom={t.icon} className="w-7 h-7 mx-auto text-vert" />
            <p className="text-sm font-semibold">{t.label}</p>
          </button>
        ))}
      </div>
      </Reveal>

      <Reveal>
      <form onSubmit={soumettre} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Titre</span>
          <input
            required
            maxLength={140}
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            placeholder="ex. Ménage complet appartement"
            className="bg-white rounded-xl px-4 py-3 border border-bordure"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Description</span>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Décrivez la mission : surfaces, produits, contraintes…"
            className="bg-white rounded-xl px-4 py-3 border border-bordure"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Lieu</span>
            <input
              required
              value={lieu}
              onChange={(e) => setLieu(e.target.value)}
              placeholder="Ville, quartier"
              className="bg-white rounded-xl px-4 py-3 border border-bordure"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Budget max (FCFA)</span>
            <input
              type="number"
              min="0"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="ex. 30000"
              className="bg-white rounded-xl px-4 py-3 border border-bordure"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Délai souhaité</span>
          <input
            value={delai}
            onChange={(e) => setDelai(e.target.value)}
            placeholder="ex. sous 48 h"
            className="bg-white rounded-xl px-4 py-3 border border-bordure"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Date souhaitée</span>
            <input
              type="date"
              value={dateSouhaitee}
              onChange={(e) => setDateSouhaitee(e.target.value)}
              className="bg-white rounded-xl px-4 py-3 border border-bordure"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Heure souhaitée</span>
            <input
              type="time"
              value={heureSouhaitee}
              onChange={(e) => setHeureSouhaitee(e.target.value)}
              className="bg-white rounded-xl px-4 py-3 border border-bordure"
            />
          </label>
        </div>

        {type === 'service' && (
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Catégorie</span>
            <select
              value={categorie}
              onChange={(e) => setCategorie(e.target.value)}
              className="bg-white rounded-xl px-4 py-3 border border-bordure"
            >
              {CATEGORIES_SERVICE.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
        )}

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Pays</span>
            <select
              value={paysNom}
              onChange={(e) => choisirPays(e.target.value)}
              className="bg-white rounded-xl px-3 py-3 border border-bordure text-sm"
            >
              <option value="">—</option>
              {PAYS_VILLES.map(([nom]) => <option key={nom} value={nom}>{nom}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Ville</span>
            <select
              value={ville}
              onChange={(e) => setVille(e.target.value)}
              className="bg-white rounded-xl px-3 py-3 border border-bordure text-sm"
              disabled={!paysNom}
            >
              <option value="">—</option>
              {villesDuPays.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Quartier</span>
          <input
            value={quartierNom}
            onChange={(e) => setQuartierNom(e.target.value)}
            placeholder="Quartier du lieu de la mission"
            className="bg-white rounded-xl px-4 py-3 border border-bordure"
          />
        </label>

        {erreur && <p className="text-sm text-red-600">{erreur}</p>}

        <div className="flex gap-3">
          <button
            type="button"
            disabled={chargement}
            onClick={() => envoyer(true)}
            className="flex-1 bg-white border border-bordure font-semibold py-3 rounded-xl"
          >
            Brouillon
          </button>
          <button
            type="submit"
            disabled={chargement}
            className="flex-[2] bg-vert text-white font-bold py-3 rounded-xl disabled:opacity-50 btn-press"
          >
            {chargement ? 'Publication…' : 'Publier'}
          </button>
        </div>
      </form>
      </Reveal>
    </Layout>
  )
}
