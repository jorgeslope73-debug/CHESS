import { useSyncExternalStore } from 'react'
import { Globe } from 'lucide-react'
import { language, setLanguage, subscribeLanguage, tr } from './language'

export default function LanguagePicker() {
  const selected = useSyncExternalStore(subscribeLanguage, language)
  return <div className="chess-language" role="group" aria-label={tr('Idioma')}>
    <Globe size={15} aria-hidden="true" />
    {(['es', 'en'] as const).map(code =>
      <button key={code} type="button" lang={code} aria-pressed={selected === code}
        onClick={() => setLanguage(code)}>{code === 'es' ? 'Español' : 'English'}</button>)}
  </div>
}
