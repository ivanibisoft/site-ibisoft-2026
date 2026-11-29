import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Canonical da SPA.
 *
 * O site é servido por uma única árvore React e o HTML entregue ao servidor não tem
 * <link rel="canonical">. Sem isso, `ibisoft.com.br` e `www.ibisoft.com.br` servem o
 * mesmo conteúdo e aparecem como páginas duplicadas.
 *
 * A regra aplicada:
 *  - A versão canônica do site é `https://www.ibisoft.com.br` (é a que o robots.txt
 *    usa nos sitemaps e a que o restante do material assume como oficial).
 *  - Rotas de administração não entram no índice e não recebem canonical.
 *  - Query string nunca entra no canonical: filtros e parâmetros de campanha não
 *    criam uma página nova.
 *  - A URL canônica é idêntica à declarada no sitemap.xml: sem barra final, exceto a home.
 */

const CANONICAL_ORIGIN = 'https://www.ibisoft.com.br'

/** Rotas que não devem ser indexadas nem receber canonical. */
const NOINDEX_PREFIXES = ['/admin', '/alterar-senha', '/audiencia', '/saude-clientes']

/**
 * Rotas que existem de fato. Precisa espelhar src/App.tsx.
 * Serve para a rota inexistente não receber canonical: um canonical numa URL que não
 * existe é conteúdo fantasma — foi assim que o Google indexou `ibisoft.com.br/home/`.
 */
const STATIC_ROUTES = [
  '/',
  '/quero-conhecer',
  '/contato',
  '/sobre-erp',
  '/sobre',
  '/cases',
  '/blog',
  '/duns',
  '/inpi',
  '/cnpj',
  '/privacidade',
  '/politica-de-privacidade',
]

const DYNAMIC_ROUTES = [/^\/segmentos\/[^/]+$/, /^\/funcionalidades\/[^/]+$/, /^\/blog\/[^/]+$/]

const routeExists = (path: string): boolean =>
  STATIC_ROUTES.includes(path) || DYNAMIC_ROUTES.some((re) => re.test(path))

const normalizePath = (pathname: string): string => {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

const ensureLink = (rel: string): HTMLLinkElement => {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  return el
}

const removeLink = (rel: string) => {
  document.head.querySelectorAll(`link[rel="${rel}"]`).forEach((el) => el.remove())
}

const ensureMeta = (attr: 'property' | 'name', key: string): HTMLMetaElement => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  return el
}

export function useCanonicalUrl() {
  const location = useLocation()

  useEffect(() => {
    const path = normalizePath(location.pathname)
    const isPrivate = NOINDEX_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )

    if (isPrivate) {
      removeLink('canonical')
      ensureMeta('name', 'robots').setAttribute('content', 'noindex, nofollow')
      return
    }

    // Rota inexistente: sem canonical e fora do índice. Não é página, é erro.
    if (!routeExists(path)) {
      removeLink('canonical')
      ensureMeta('name', 'robots').setAttribute('content', 'noindex, follow')
      return
    }

    // Sem barra final (exceto a home), exatamente como o sitemap.xml declara —
    // divergência entre canonical e sitemap faz o Google tratar como URLs diferentes.
    const canonical = `${CANONICAL_ORIGIN}${path}`

    ensureLink('canonical').setAttribute('href', canonical)

    // og:url acompanha o canonical para não haver divergência entre o que a rede
    // social lê e o que o buscador considera a página oficial.
    ensureMeta('property', 'og:url').setAttribute('content', canonical)

    // Volta ao estado indexável ao sair de uma rota de administração.
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (robots) robots.remove()
  }, [location.pathname])
}
