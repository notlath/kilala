import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './shell'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// A software keyboard can shrink the visible area after the browser has already focused the field.
const viewport = window.visualViewport
viewport?.addEventListener('resize', () => {
  const field = document.activeElement
  if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return
  const { top, bottom } = field.getBoundingClientRect()
  if (top >= viewport.offsetTop && bottom <= viewport.offsetTop + viewport.height) return
  field.scrollIntoView({ block: 'center', inline: 'nearest' })
})
