import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

// Ajoute .is-visible quand l'élément entre dans le viewport (une seule fois).
export default function Reveal({
  children,
  className = '',
  delai = 0,
}: {
  children: ReactNode
  className?: string
  delai?: number
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entrees) => {
        entrees.forEach((e) => {
          if (e.isIntersecting) {
            el.classList.add('is-visible')
            io.disconnect()
          }
        })
      },
      { threshold: 0.15 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`reveal ${className}`}
      style={delai ? { animationDelay: `${delai}ms` } : undefined}
    >
      {children}
    </div>
  )
}
