import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useUtilisateur } from '../hooks/useUtilisateur'

const LIENS: { vers: string; label: string; icone: string; roles?: string[] }[] = [
  { vers: '/', label: 'Accueil', icone: '⌂' },
  { vers: '/missions', label: 'Missions', icone: '◈' },
  { vers: '/demandes/nouvelle', label: 'Publier', icone: '＋', roles: ['client'] },
  { vers: '/profil', label: 'Profil', icone: '◉' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { utilisateur, chargement } = useUtilisateur()

  if (chargement || !utilisateur) {
    return (
      <div className="min-h-screen bg-beige flex items-center justify-center">
        <p className="text-vert">Chargement…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-beige pb-20">
      <header className="bg-vert text-white px-4 py-3 flex items-center justify-between">
        <span className="font-bold">Relais Diaspora</span>
        <span className="text-sm opacity-80">{utilisateur.pseudonyme}</span>
      </header>

      <main className="max-w-md mx-auto px-4 py-4 flex flex-col gap-4">
        {children}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-bordure">
        <div className="max-w-md mx-auto flex justify-around py-2">
          {LIENS.filter((l) => !l.roles || l.roles.includes(utilisateur.role)).map((l) => (
            <NavLink
              key={l.vers}
              to={l.vers}
              end={l.vers === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center text-xs px-3 py-1 rounded-lg ${
                  isActive ? 'text-vert font-bold' : 'text-gray-500'
                }`
              }
            >
              <span className="text-lg" aria-hidden="true">{l.icone}</span>
              {l.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
