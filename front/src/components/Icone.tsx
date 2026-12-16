export type NomIcone =
  | 'accueil'
  | 'missions'
  | 'publier'
  | 'profil'
  | 'course'
  | 'service'
  | 'maison'
  | 'construction'
  | 'appel'
  | 'micro'
  | 'micro-couper'
  | 'chat'
  | 'alerte'
  | 'envoyer'
  | 'cadenas'
  | 'litige'
  | 'reglages'
  | 'etoile'
  | 'precedent'
  | 'suivant'

// Tracés SVG inspirés de Lucide (style trait, currentColor) — aucune dépendance.
const TRACES: Record<NomIcone, string> = {
  accueil: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6',
  missions: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  publier: 'M12 5v14M5 12h14',
  profil: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  course: 'M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.5-1.2L21 8H6M9 20a.8.8 0 1 0 0-1.6A.8.8 0 0 0 9 20Zm9 0a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6Z',
  service: 'M12 3v3M12 18v3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M3 12h3M18 12h3M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  maison: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5',
  construction: 'm14.5 5.5 4 4L8 20H4v-4L14.5 5.5ZM13 7l4 4',
  appel: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.6-1.3a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2Z',
  micro: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4',
  'micro-couper': 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M4 4l16 16',
  chat: 'M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.6 8.6 0 0 1-3.8-.9L3 20l1-5.7a8.4 8.4 0 1 1 17-2.8Z',
  alerte: 'M12 3 2 20h20L12 3ZM12 10v4M12 17.5h.01',
  envoyer: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z',
  cadenas: 'M5 11h14v10H5V11ZM8 11V7a4 4 0 0 1 8 0v4',
  litige: 'M12 3v18M5 7l7-4 7 4M5 7l-2 6a3.5 3.5 0 0 0 7 0L8 7M16 7l-2 6a3.5 3.5 0 0 0 7 0l-2-6M3 21h18',
  reglages: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h.1a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1Z',
  etoile: 'M12 2.5 14.9 8.6l6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9L12 2.5Z',
  precedent: 'M15 18l-6-6 6-6',
  suivant: 'M9 18l6-6-6-6',
}

export default function Icone({
  nom,
  plein = false,
  className = 'w-5 h-5',
}: {
  nom: NomIcone
  plein?: boolean
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={plein ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={plein ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRACES[nom]} />
    </svg>
  )
}
