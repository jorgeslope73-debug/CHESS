import LanguagePicker from './chess/LanguagePicker'
import { updateDocument } from './chess/language'
import { opening } from './opening'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ChessGame from './chess/ChessGame'

updateDocument()
const root = createRoot(document.getElementById('root')!)
// Direct invitations skip the lobby. Offer the same choice during the intro
// without making players confirm or delaying the connection.
if (new URLSearchParams(location.search).has('partida')) {
  root.render(<div className="chess-invite-language"><LanguagePicker /></div>)
}
opening(() => root.render(
  <StrictMode>
    <ChessGame />
  </StrictMode>,
))
