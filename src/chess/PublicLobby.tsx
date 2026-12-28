import LanguagePicker from './LanguagePicker'
import { tr } from './language'
import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Globe, Plus, X } from 'lucide-react'
import { validAlias, type MatchMode } from './matchState'
import { validRoom } from './resumeMatch'

type Entry = { alias: string; hostColor: 'w' | 'b'; room: string | null }
type Directory = { connected: number; rooms: Entry[] }
type Start = (mode: MatchMode) => void

function DirectoryPanel({ start }: { start: Start }) {
  const [list, setList] = useState<Directory | null>(null)
  const [offline, setOffline] = useState(false)
  const [alias, setAlias] = useState('')
  const [color, setColor] = useState<'w' | 'b'>('w')
  const name = alias.trim()
  const valid = validAlias(name)
  useEffect(() => {
    let closed = false
    let retry = 0
    let socket: WebSocket
    function connect() {
      if (closed) return
      socket = new WebSocket(import.meta.env.VITE_CHESS_RELAY)
      const timer = window.setTimeout(() => socket.close(), 75000)
      socket.onopen = () => socket.send(JSON.stringify({ role: 'lobby', version: 2 }))
      socket.onmessage = ({ data }) => {
        if (closed) return
        const packet = JSON.parse(data)
        if (packet.event !== 'lobby' || !Array.isArray(packet.rooms)) return
        window.clearTimeout(timer)
        setList(packet)
        setOffline(false)
      }
      socket.onclose = () => {
        window.clearTimeout(timer)
        if (closed) return
        setList(null)
        setOffline(true)
        retry = window.setTimeout(connect, 3500)
      }
    }
    connect()
    return () => { closed = true; window.clearTimeout(retry); socket.close() }
  }, [])

  return <>
    <div className="public-title">
      <Dialog.Title>{tr('Sala pública')}</Dialog.Title>
      <Dialog.Close className="chess-control" aria-label={tr('Cerrar sala')}><X size={18}/></Dialog.Close>
    </div>
    <LanguagePicker />
    <Dialog.Description role="status">{list ? `${list.connected} ${tr('en línea')} · ${list.rooms.filter(r => r.room).length} ${tr('disponibles')}` :
      offline ? tr('Reconectando con la sala…') : tr('Conectando con la sala…')}</Dialog.Description>
    <div className="public-list">
      {list && !list.rooms.length && <p>{tr('No hay partidas. Crea la primera para que alguien se una.')}</p>}
      {list?.rooms.map(({ alias, room, hostColor }, i) => <div className="public-entry" key={room ?? 'busy-' + i}>
        <span aria-hidden="true">{hostColor === 'w' ? '♞' : '♘'}</span>
        <div><strong>{alias}</strong>{room && <small>{tr('Jugarás con')} {hostColor === 'w' ? tr('negras') : tr('blancas')}</small>}</div>
        {room && validRoom.test(room)
          ? <button className="chess-control" aria-label={`${tr('Unirse a')} ${alias}`} disabled={!!name && !valid} onClick={() => start({ role: 'guest', room, hostColor, alias: name || undefined })}>{tr('Unirse')}</button>
          : <small>{tr('Jugando')}</small>}
      </div>)}
    </div>
    <form onSubmit={event => {
      event.preventDefault()
      if (list && valid) start({ role: 'host', publicAlias: name, hostColor: color })
    }}>
      <label htmlFor="public-alias">{tr('Tu alias · opcional para unirte')}</label>
      <input id="public-alias" autoComplete="off" maxLength={20} placeholder={tr('Escribe un apodo')} required value={alias} onChange={event => setAlias(event.target.value)} />
      {alias && !valid && <small>{tr('Usa letras, números, espacios, puntos o guiones.')}</small>}
      <div className="public-colors">{(['w', 'b'] as const).map(c =>
        <button type="button" className="chess-control" key={c} aria-pressed={color === c} onClick={() => setColor(c)}>
          {c === 'w' ? tr('♔ Blancas') : tr('♚ Negras')}
        </button>)}</div>
      <button className="chess-control public-create" disabled={!list || !valid}><Plus size={17}/>{tr('Crear partida pública')}</button>
      <small>{tr('Al crear una partida, tu alias será público. Si te unes, solo lo verá tu rival.')}</small>
    </form>
  </>
}

export default function PublicLobby({ start, mobile }: { start: Start; mobile?: boolean }) {
  return <Dialog.Root>
    <Dialog.Trigger className={`chess-control public-open ${mobile ? 'chess-mobile-saved' : ''}`}><Globe size={17}/>{tr('Buscar o crear partida pública')}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="chess-dialog-overlay" />
      <Dialog.Content className="chess-dialog public-dialog">
        <DirectoryPanel start={start}/>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
