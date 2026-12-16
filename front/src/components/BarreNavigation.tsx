import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icone from './Icone'

// Parcours guidé : chaque section pointe vers la page « suivante ».
// « Précédent » utilise la pile des pages visitées dans la session.
const ETAPES: { prefix: string; suivant: string | null }[] = [
  { prefix: '/', suivant: '/connexion' },
  { prefix: '/connexion', suivant: '/inscription' },
  { prefix: '/inscription', suivant: '/app' },
  { prefix: '/verification-otp', suivant: '/app' },
  { prefix: '/app', suivant: '/missions' },
  { prefix: '/missions', suivant: '/demandes/nouvelle' },
  { prefix: '/demandes', suivant: '/profil' },
  { prefix: '/profil', suivant: '/admin' },
  { prefix: '/admin', suivant: null },
]

const pile: string[] = []

function etapeDe(pathname: string) {
  if (pathname === '/') return ETAPES[0]
  return ETAPES.find((e) => e.prefix !== '/' && pathname.startsWith(e.prefix))
}

export default function BarreNavigation() {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (pile[pile.length - 1] !== pathname) pile.push(pathname)
  }, [pathname])

  // Pas de barre pendant un appel (interface plein écran).
  if (pathname.includes('/appel')) return null

  const etape = etapeDe(pathname)
  const peutPrecedent = pile.length > 1
  const suivant = etape?.suivant ?? null

  return (
    <div className="fixed bottom-20 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto flex items-center gap-2 bg-white/95 backdrop-blur border border-bordure rounded-full shadow-lg px-2 py-1.5">
        <button
          type="button"
          disabled={!peutPrecedent}
          onClick={() => {
            pile.pop()
            navigate(pile[pile.length - 1])
          }}
          className="btn-press flex items-center gap-1 px-3 py-2 rounded-full text-sm font-medium text-vert disabled:opacity-40"
        >
          <Icone nom="precedent" className="w-4 h-4" />
          Précédent
        </button>
        <span className="w-px h-5 bg-bordure" aria-hidden="true" />
        <button
          type="button"
          disabled={!suivant}
          onClick={() => suivant && navigate(suivant)}
          className="btn-press flex items-center gap-1 px-3 py-2 rounded-full text-sm font-medium text-vert disabled:opacity-40"
        >
          Suivant
          <Icone nom="suivant" className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
