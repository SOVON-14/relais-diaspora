const STATUTS_DEMANDE: Record<string, { label: string; classe: string }> = {
  brouillon: { label: 'Brouillon', classe: 'bg-gray-200 text-gray-600' },
  publiee: { label: 'En attente', classe: 'bg-amber-100 text-amber-800' },
  attribuee: { label: 'Attribuée', classe: 'bg-emerald-100 text-emerald-800' },
  en_cours: { label: 'En cours', classe: 'bg-sky-100 text-sky-800' },
  livree: { label: 'Livrée', classe: 'bg-sky-100 text-sky-800' },
  confirmee: { label: 'Confirmée', classe: 'bg-emerald-100 text-emerald-800' },
  annulee: { label: 'Annulée', classe: 'bg-red-100 text-red-700' },
}

const STATUTS_MISSION: Record<string, { label: string; classe: string }> = {
  attribuee: { label: 'Attribuée', classe: 'bg-amber-100 text-amber-800' },
  en_cours: { label: 'En cours', classe: 'bg-sky-100 text-sky-800' },
  livree: { label: 'Livrée', classe: 'bg-sky-100 text-sky-800' },
  confirmee: { label: 'Confirmée', classe: 'bg-emerald-100 text-emerald-800' },
  annulee: { label: 'Annulée', classe: 'bg-red-100 text-red-700' },
  litige: { label: 'Litige', classe: 'bg-red-100 text-red-700' },
}

const STATUTS_PAIEMENT: Record<string, { label: string; classe: string }> = {
  initie: { label: 'Initié', classe: 'bg-gray-200 text-gray-600' },
  sequestre: { label: 'Séquestre', classe: 'bg-amber-100 text-amber-800' },
  attente_confirmation: { label: 'En attente', classe: 'bg-sky-100 text-sky-800' },
  verse: { label: 'Versé', classe: 'bg-emerald-100 text-emerald-800' },
  cloture: { label: 'Clôturé', classe: 'bg-emerald-100 text-emerald-800' },
  litige: { label: 'Litige', classe: 'bg-red-100 text-red-700' },
  rembourse: { label: 'Remboursé', classe: 'bg-gray-200 text-gray-600' },
}

const TYPES_DEMANDE: Record<string, string> = {
  course: 'Course',
  service: 'Service',
  maison: 'Maison vide',
  construction: 'Construction',
}

export function Badge({ type, valeur }: { type: 'demande' | 'mission' | 'paiement'; valeur: string }) {
  const table = type === 'demande' ? STATUTS_DEMANDE : type === 'mission' ? STATUTS_MISSION : STATUTS_PAIEMENT
  const s = table[valeur] ?? { label: valeur, classe: 'bg-gray-200 text-gray-600' }
  return (
    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${s.classe}`}>
      {s.label}
    </span>
  )
}

export function BadgeType({ type }: { type: string }) {
  return (
    <span className="inline-block text-xs font-semibold px-2 py-0.5 rounded-full bg-vert/10 text-vert">
      {TYPES_DEMANDE[type] ?? type}
    </span>
  )
}
