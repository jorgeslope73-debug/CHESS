import type { MatchMode, MatchState } from './matchState'
import { playerColorFor } from './matchState'
import { saveLocalGame } from './savedGames'

const last = 'jorge:ajedrez:activa'
const prefix = 'jorge:ajedrez:sesion:'
const validKey = /^[a-f0-9-]{32,64}$/
export const validRoom = /^r_[a-f0-9]{40}$/

function snapshot(room: string, role: MatchMode['role']) {
  const name = prefix + role + ':' + room
  try {
    const data = JSON.parse(localStorage.getItem(name) ?? 'null')
    if (data && data.role === role && typeof data.key === 'string' && validKey.test(data.key) && (data.expires === null || data.expires > Date.now())) return data
    localStorage.removeItem(name)
  } catch { /* Storage is optional. */ }
}

function installedApp() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
}

// Only an explicit browser reload can restore a host automatically.
// Invitations are handled separately by ChessGame, before this check.
export function resumeMode(): MatchMode | null {
  if (installedApp()) return null
  const room = new URL(window.location.href).searchParams.get('reanudar')
  if (!room || !validRoom.test(room) || !snapshot(room, 'host')) return null
  return { role: 'host', resumeRoom: room }
}

function clearRoomUrl() {
  const url = new URL(window.location.href)
  if (!['partida', 'reanudar', 'anfitrion'].some(key => url.searchParams.has(key))) return
  url.searchParams.delete('partida')
  url.searchParams.delete('reanudar')
  url.searchParams.delete('anfitrion')
  window.history.replaceState(window.history.state, '', url)
}

export function playerKey(mode: MatchMode) {
  if (mode.role === 'host') return mode.resumeRoom ? snapshot(mode.resumeRoom, 'host')?.key as string | undefined : crypto.randomUUID()
  const key = 'jorge:ajedrez:invitado:' + mode.room
  const token = crypto.randomUUID()
  try {
    const saved = snapshot(mode.room, mode.role)?.key ?? localStorage.getItem(key)
    if (saved && validKey.test(saved)) return saved
    localStorage.setItem(key, token)
  } catch { /* Remain connected in this tab. */ }
  return token
}

export function remember(mode: MatchMode, key: string, state: MatchState, finished: boolean) {
  const room = state.room
  if (!room) return
  if (finished) {
    forget(room, mode.role)
    clearRoomUrl()
    return
  }
  try {
    const id = mode.role + ':' + room
    localStorage.setItem(prefix + id, JSON.stringify({
      role: mode.role, key, moves: state.moves, color: playerColorFor(mode, state), rival: state.rivalAlias,
      // Older tabs delete sessions with a null expiry on storage events.
      updated: Date.now(), expires: Number.MAX_SAFE_INTEGER,
    }))
    // Avoid relaunching into a stale room URL when iOS restores the app.
    if (installedApp()) {
      clearRoomUrl()
      return
    }
    if (mode.role === 'guest') {
      const url = new URL(window.location.href)
      if (url.searchParams.get('partida') !== room) {
        url.searchParams.set('partida', room)
        window.history.replaceState(window.history.state, '', url)
      }
    }
    if (mode.role === 'host') {
      const url = new URL(window.location.href)
      if (url.searchParams.get('reanudar') !== room) {
        url.searchParams.set('reanudar', room)
        window.history.replaceState(window.history.state, '', url)
      }
    }
  } catch { /* Do not block a live game if storage is disabled. */ }
}

export function forget(room: string, role: MatchMode['role'], backup = false) {
  const id = role + ':' + room
  const name = prefix + id
  let saved = false
  try {
    const data = snapshot(room, role)
    if (backup && data?.moves?.length) saved = Boolean(saveLocalGame(data.color, data.moves, 'copia-' + room))
    localStorage.removeItem(name)
    if (role === 'guest') localStorage.removeItem('jorge:ajedrez:invitado:' + room)
    if (localStorage.getItem(last) === id) localStorage.removeItem(last)
  } catch { /* Storage is optional. */ }
  return saved
}

export function activeGames() {
  const games: { id: string; mode: MatchMode; rival: string; updated: number; color: string }[] = []
  try {
    for (const id of Object.keys(localStorage)) {
      if (!id.startsWith(prefix)) continue
      const [role, room] = id.slice(prefix.length).split(':')
      if ((role !== 'host' && role !== 'guest') || !validRoom.test(room)) continue
      const data = snapshot(room, role)
      if (!data) continue
      if (data.finished) {
        forget(room, role)
        continue
      }
      const mode: MatchMode = role === 'host' ? { role, resumeRoom: room } : { role, room }
      games.push({ id, mode, rival: typeof data.rival === 'string' ? data.rival : '',
        updated: Number(data.updated) || 0, color: data.color })
    }
  } catch { /* Storage is optional. */ }
  return games.sort((a, b) => b.updated - a.updated)
}
