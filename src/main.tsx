/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App'
import './main.css'
import faviconUrl from './assets/favicon-64-e20ba.png'

// Favicon e apple-touch-icon: a URL vem do import, então o Vite empacota o PNG
// com hash no build e o link sempre aponta para um arquivo existente.
function setHeadIcon(rel: string, href: string) {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!link) {
    link = document.createElement('link')
    link.rel = rel
    document.head.appendChild(link)
  }
  link.type = 'image/png'
  link.href = href
}
setHeadIcon('icon', faviconUrl)
setHeadIcon('apple-touch-icon', faviconUrl)

// @skip-protected: Do not remove. Required for React rendering.
createRoot(document.getElementById('root')!).render(<App />)
