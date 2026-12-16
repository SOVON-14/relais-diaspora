import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

const DUREE_MS = 4500

// Défilement automatique ; respect de prefers-reduced-motion et pause au survol.
export default function Carrousel({ children }: { children: ReactNode[] }) {
  const [actif, setActif] = useState(0)
  const [enPause, setEnPause] = useState(false)
  const total = children.length

  useEffect(() => {
    if (enPause || total <= 1) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setActif((i) => (i + 1) % total), DUREE_MS)
    return () => clearInterval(timer)
  }, [enPause, total])

  return (
    <div
      className="relative"
      onMouseEnter={() => setEnPause(true)}
      onMouseLeave={() => setEnPause(false)}
      onFocus={() => setEnPause(true)}
      onBlur={() => setEnPause(false)}
    >
      <div className="overflow-hidden rounded-3xl">
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${actif * 100}%)` }}
        >
          {children.map((slide, i) => (
            <div key={i} className="w-full shrink-0">
              {slide}
            </div>
          ))}
        </div>
      </div>

      {total > 1 && (
        <div className="flex justify-center gap-2 mt-3" role="tablist" aria-label="Diaporama">
          {children.map((_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === actif}
              aria-label={`Diapositive ${i + 1}`}
              onClick={() => setActif(i)}
              className={`h-2 rounded-full transition-all ${
                i === actif ? 'w-6 bg-vert' : 'w-2 bg-bordure hover:bg-vert/40'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
