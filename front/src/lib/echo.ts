import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { API_URL } from '../api/client'

declare global {
  interface Window {
    Pusher: typeof Pusher
  }
}
window.Pusher = Pusher

const CLE = import.meta.env.VITE_REVERB_KEY || import.meta.env.VITE_REVERB_APP_KEY
const HOTES_REVERB = ['reverb', 'localhost', '127.0.0.1']

let echo: Echo<'reverb'> | null = null

export function clientEcho(): Echo<'reverb'> | null {
  if (echo || !CLE) return echo

  const hote = import.meta.env.VITE_REVERB_HOST || location.hostname
  const https = location.protocol === 'https:'
  const port = Number(import.meta.env.VITE_REVERB_PORT ?? (https ? 443 : 8080))

  echo = new Echo<'reverb'>({
    broadcaster: 'reverb',
    key: CLE,
    wsHost: HOTES_REVERB.includes(hote) ? location.hostname : hote,
    wsPort: port,
    wssPort: port,
    forceTLS: https,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${API_URL}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') ?? ''}`,
        Accept: 'application/json',
      },
    },
  })
  return echo
}
