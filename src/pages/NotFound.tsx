/* Página 404 da aplicação — exibida quando a rota não existe no React Router.
   Atende a SPA e oferece os caminhos principais, além de manter o visitante no site.
   O status HTTP em SPA com rotas no cliente é sempre 200; o 404 de status de verdade
   fica em public/404.html, servido pelo Skip para arquivo estático inexistente. */
import { Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { ArrowLeft, BookOpen, Home } from 'lucide-react'

const ATALHOS = [
  { to: '/', label: 'Página inicial' },
  { to: '/sobre-erp', label: 'Sobre o ERP' },
  { to: '/cases', label: 'Cases de sucesso' },
  { to: '/funcionalidades/visao-geral', label: 'Funcionalidades' },
  { to: '/quero-conhecer', label: 'Falar com especialista' },
]

const NotFound = () => {
  const location = useLocation()

  useEffect(() => {
    console.warn('[404] Rota inexistente:', location.pathname)

    // Uma página que não existe não pode declarar canonical nem entrar no índice:
    // canonical aqui apontaria para uma URL inexistente e criaria conteúdo fantasma.
    document.head.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove())

    let robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.setAttribute('name', 'robots')
      document.head.appendChild(robots)
    }
    robots.setAttribute('content', 'noindex, follow')
  }, [location.pathname])

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-xl">
        <p className="text-xs font-bold uppercase tracking-widest text-accent mb-3">Erro 404</p>
        <h1 className="text-3xl font-bold tracking-tight mb-3">
          Esta página não existe (ou mudou de endereço)
        </h1>
        <p className="text-muted-foreground mb-8">
          O endereço <code className="font-mono text-sm">{location.pathname}</code> não corresponde
          a nenhuma página do site. Estes são os caminhos principais:
        </p>

        <ul className="divide-y border-y rounded-lg overflow-hidden mb-8">
          {ATALHOS.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="flex items-center justify-between px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
              >
                {item.label}
                <span aria-hidden="true" className="text-muted-foreground">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <Home className="h-4 w-4" />
            Ir para a página inicial
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <a
            href="https://consultas.ibisoft.com.br/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted/60 transition-colors"
          >
            <BookOpen className="h-4 w-4" />
            Consultas fiscais
          </a>
        </div>

        <p className="text-xs text-muted-foreground mt-8">
          Se você chegou por um link antigo, é provável que o endereço tenha mudado. Se precisar,
          fale com a gente em{' '}
          <Link to="/quero-conhecer" className="underline hover:text-foreground">
            ibisoft.com.br/quero-conhecer
          </Link>
          .
        </p>
      </div>
    </div>
  )
}

export default NotFound
