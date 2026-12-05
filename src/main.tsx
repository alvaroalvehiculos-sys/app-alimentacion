import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { iniciarSync } from './sync'
import './index.css'

registerSW({ immediate: true })
// Pide al navegador que no borre los datos locales si anda corto de espacio
navigator.storage?.persist?.().catch(() => {})

// En Apps Script, primero se baja la copia de Drive (si la hay) y luego se pinta la app
iniciarSync().finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
