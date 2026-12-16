import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import Layout from '../../components/Layout'
import Reveal from '../../components/Reveal'
import Icone from '../../components/Icone'
import { useUtilisateur } from '../../hooks/useUtilisateur'
import { chargerMessages, envoyerMessage } from '../../api/messages'
import type { Message } from '../../api/messages'
import { chargerMission } from '../../api/missions'
import { clientEcho } from '../../lib/echo'
import { ErreurApi } from '../../api/client'

export default function Conversation() {
  const { id } = useParams()
  const { utilisateur } = useUtilisateur()
  const [messages, setMessages] = useState<Message[]>([])
  const [texte, setTexte] = useState('')
  const [erreur, setErreur] = useState('')
  const [titre, setTitre] = useState('Conversation')
  const finRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const recharger = useCallback(() => {
    if (!id) return
    chargerMessages(Number(id))
      .then((r) => setMessages(r.data))
      .catch(() => {})
  }, [id])

  useEffect(() => {
    if (!id || !utilisateur) return
    recharger()
    chargerMission(Number(id))
      .then((d) => setTitre(d.mission.request?.titre ?? 'Mission'))
      .catch(() => {})

    // Temps réel via Reverb (canal privé mission.{id}) ; polling en secours.
    const echo = clientEcho()
    let canal: { listen: (e: string, cb: () => void) => unknown; stopListening?: unknown } | null = null
    if (echo) {
      try {
        canal = echo.private(`mission.${id}`).listen('MessageSent', recharger)
      } catch {
        canal = null
      }
    }
    timerRef.current = setInterval(recharger, canal ? 15000 : 5000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (canal && echo) echo.leave(`mission.${id}`)
    }
  }, [id, recharger, utilisateur])

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function envoyer(event: FormEvent) {
    event.preventDefault()
    const contenu = texte.trim()
    if (!contenu || !id) return
    setTexte('')
    try {
      await envoyerMessage(Number(id), contenu)
      recharger()
    } catch (e) {
      setTexte(contenu)
      setErreur(e instanceof ErreurApi ? e.message : 'Message non envoyé.')
      setTimeout(() => setErreur(''), 5000)
    }
  }

  return (
    <Layout>
      <h1 className="text-lg font-bold text-vert truncate">{titre}</h1>

      <Reveal>
      <div className="bg-white rounded-2xl p-4 shadow-sm min-h-[50vh] flex flex-col gap-2">
        {messages.length === 0 && (
          <p className="text-sm text-gray-400 text-center mt-8">
            Aucun message — la conversation est modérée automatiquement.
          </p>
        )}
        {messages.map((m) => {
          const moi = m.auteur_id === utilisateur?.id
          return (
            <div
              key={m.id}
              className={`msg-in max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                moi ? 'self-end bg-vert text-white' : 'self-start bg-beige'
              } ${m.flag_contact ? 'opacity-70' : ''}`}
            >
              {m.flag_contact ? (
                <span>
                  <span aria-hidden="true">*** *** ***</span>
                  <span className="inline-flex items-center gap-1 text-[10px] opacity-80"><Icone nom="alerte" className="w-3 h-3" /> Coordonnée masquée</span>
                </span>
              ) : (
                m.contenu_affiche || m.contenu
              )}
              <span className={`block text-[10px] mt-1 ${moi ? 'text-white/70' : 'text-gray-400'}`}>
                {new Date(m.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )
        })}
        <div ref={finRef} />
      </div>
      </Reveal>

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <form onSubmit={envoyer} className="flex gap-2">
        <input
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder="Votre message…"
          className="flex-1 bg-white rounded-xl px-4 py-3 border border-bordure"
        />
        <button type="submit" aria-label="Envoyer" className="bg-vert text-white font-bold px-4 rounded-xl inline-flex items-center">
          <Icone nom="envoyer" className="w-5 h-5" />
        </button>
      </form>
    </Layout>
  )
}
