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

const CATEGORIES_SERVICE = ['menage', 'bricolage', 'informatique', 'autre']

export default function NouvelleDemande() {
  const navigate = useNavigate()
  const { utilisateur } = useUtilisateur()
  const [type, setType] = useState<TypeDemande>('service')
  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('')
  const [dateSouhaitee, setDateSouhaitee] = useState('')
  const [heureSouhaitee, setHeureSouhaitee] = useState('')
  const [categorie, setCategorie] = useState('menage')
  const [articles, setArticles] = useState<{ nom: string; quantite: string }[]>([{ nom: '', quantite: '1' }])
  const [periodeDebut, setPeriodeDebut] = useState('')
  const [periodeFin, setPeriodeFin] = useState('')
  const [frequenceVisite, setFrequenceVisite] = useState('')
  const [chantier, setChantier] = useState('')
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
    if (type === 'course') {
      return {
        ...geo,
        articles: articles
          .filter((a) => a.nom.trim())
          .map((a) => ({ nom: a.nom.trim(), quantite: Math.max(1, Number(a.quantite) || 1) })),
      }
    }
    if (type === 'service') {
      return { ...geo, categorie }
    }
    if (type === 'maison') {
      return {
        ...geo,
        periode_debut: periodeDebut,
        periode_fin: periodeFin,
        frequence_visite: frequenceVisite.trim() || undefined,
      }
    }
    if (type === 'construction') {
      return { ...geo, chantier: chantier.trim() }
    }
    return geo
  }

  async function envoyer(brouillon: boolean) {
    if (type === 'course' && !articles.some((a) => a.nom.trim())) {
      setErreur('Ajoutez au moins un article à la course.')
      return
    }
    setErreur('')
    setChargement(true)
    try {
      const donnees = {
        type,
        titre: titre.trim(),
        description: description.trim() || undefined,
        budget_plafond: budget ? Number(budget) : undefined,
        delai_souhaite:
          dateSouhaitee
            ? `prévue le ${dateSouhaitee.split('-').reverse().join('/')} ${heureSouhaitee ? `à ${heureSouhaitee}` : ''}`.trim()
            : undefined,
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

        {type === 'course' && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Articles à acheter</span>
            {articles.map((a, i) => (
              <div key={i} className="grid grid-cols-[1fr_72px_36px] gap-2">
                <input
                  value={a.nom}
                  onChange={(e) => setArticles(articles.map((x, j) => (j === i ? { ...x, nom: e.target.value } : x)))}
                  placeholder="ex. Riz 25 kg"
                  className="bg-white rounded-xl px-3 py-3 border border-bordure text-sm"
                />
                <input
                  type="number" min="1" value={a.quantite}
                  onChange={(e) => setArticles(articles.map((x, j) => (j === i ? { ...x, quantite: e.target.value } : x)))}
                  placeholder="Qté"
                  className="bg-white rounded-xl px-3 py-3 border border-bordure text-sm"
                />
                <button
                  type="button"
                  disabled={articles.length === 1}
                  onClick={() => setArticles(articles.filter((_, j) => j !== i))}
                  className="bg-white border border-bordure rounded-xl text-sm text-gray-500 disabled:opacity-30"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setArticles([...articles, { nom: '', quantite: '1' }])}
              className="self-start flex items-center gap-1 text-sm font-semibold text-vert"
            >
              <Icone nom="publier" className="w-4 h-4" /> Ajouter un article
            </button>
          </div>
        )}

        {type === 'maison' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Début de la période</span>
                <input
                  type="date" required value={periodeDebut}
                  onChange={(e) => setPeriodeDebut(e.target.value)}
                  className="bg-white rounded-xl px-4 py-3 border border-bordure"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Fin de la période</span>
                <input
                  type="date" required min={periodeDebut} value={periodeFin}
                  onChange={(e) => setPeriodeFin(e.target.value)}
                  className="bg-white rounded-xl px-4 py-3 border border-bordure"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Fréquence de visite (optionnel)</span>
              <input
                value={frequenceVisite}
                onChange={(e) => setFrequenceVisite(e.target.value)}
                placeholder="ex. 2 fois par semaine"
                className="bg-white rounded-xl px-4 py-3 border border-bordure"
              />
            </label>
          </>
        )}

        {type === 'construction' && (
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Chantier</span>
            <input
              required value={chantier}
              onChange={(e) => setChantier(e.target.value)}
              placeholder="ex. Construction d'une villa R+1"
              className="bg-white rounded-xl px-4 py-3 border border-bordure"
            />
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
