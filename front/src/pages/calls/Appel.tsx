import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Room, RoomEvent, Track } from 'livekit-client'
import Layout from '../../components/Layout'
import Icone from '../../components/Icone'
import { jetonAppel } from '../../api/missions'
import { ErreurApi } from '../../api/client'

export default function Appel() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [statut, setStatut] = useState<'idle' | 'connexion' | 'en_cours' | 'erreur'>('idle')
  const [muet, setMuet] = useState(false)
  const [duree, setDuree] = useState(0)
  const [erreur, setErreur] = useState('')
  const roomRef = useRef<Room | null>(null)
  const audioRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      roomRef.current?.disconnect()
      roomRef.current = null
    }
  }, [])

  useEffect(() => {
    if (statut !== 'en_cours') return
    const t = setInterval(() => setDuree((d) => d + 1), 1000)
    return () => clearInterval(t)
  }, [statut])

  async function rejoindre() {
    if (!id) return
    setStatut('connexion')
    setErreur('')
    try {
      const jeton = await jetonAppel(Number(id))
      if (!jeton.url || !jeton.token) throw new Error('Jeton incomplet.')

      const room = new Room({ adaptiveStream: true, dynacast: true })
      roomRef.current = room

      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Audio && audioRef.current) {
          const el = track.attach()
          el.autoplay = true
          audioRef.current.appendChild(el)
        }
      })
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach().forEach((el) => el.remove())
      })
      room.on(RoomEvent.Disconnected, () => {
        setStatut('idle')
        navigate(`/missions/${id}`)
      })

      await room.connect(jeton.url, jeton.token)
      await room.localParticipant.setMicrophoneEnabled(true)
      setStatut('en_cours')
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Impossible de rejoindre l’appel.')
      setStatut('erreur')
    }
  }

  async function raccrocher() {
    await roomRef.current?.disconnect()
    roomRef.current = null
    navigate(`/missions/${id}`)
  }

  async function basculerMicro() {
    const room = roomRef.current
    if (!room) return
    const actif = await room.localParticipant.setMicrophoneEnabled(muet)
    setMuet(!actif)
  }

  const mm = String(Math.floor(duree / 60)).padStart(2, '0')
  const ss = String(duree % 60).padStart(2, '0')

  return (
    <Layout>
      <div className="bg-vert text-white rounded-3xl p-8 flex flex-col items-center gap-6 min-h-[55vh] justify-center">
        <div className="h-20 w-20 rounded-full bg-white/20 flex items-center justify-center text-white">
          <Icone nom="appel" className="w-10 h-10" />
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold">Appel mission #{id}</p>
          <p className="text-white/70 text-sm">
            {statut === 'en_cours' ? `${mm}:${ss} · ${muet ? 'micro coupé' : 'micro actif'}` : 'Audio only — LiveKit'}
          </p>
        </div>
        <div ref={audioRef} />
      </div>

      {statut === 'idle' && (
        <button onClick={rejoindre} className="bg-vert text-white font-bold py-3 rounded-2xl w-full btn-press">
          Rejoindre l'appel
        </button>
      )}
      {statut === 'connexion' && (
        <p className="text-center text-vert font-semibold">Connexion…</p>
      )}
      {statut === 'en_cours' && (
        <div className="flex gap-3">
          <button
            onClick={basculerMicro}
            className={`flex-1 py-3 rounded-2xl font-semibold ${muet ? 'bg-gray-300' : 'bg-white border border-bordure'}`}
          >
            {muet ? (
              <span className="inline-flex items-center gap-2"><Icone nom="micro" className="w-4 h-4" /> Activer</span>
            ) : (
              <span className="inline-flex items-center gap-2"><Icone nom="micro-couper" className="w-4 h-4" /> Couper</span>
            )}
          </button>
          <button onClick={raccrocher} className="flex-1 bg-red-600 text-white font-bold py-3 rounded-2xl">
            Raccrocher
          </button>
        </div>
      )}
      {erreur && <p className="text-sm text-red-600 text-center">{erreur}</p>}
    </Layout>
  )
}
