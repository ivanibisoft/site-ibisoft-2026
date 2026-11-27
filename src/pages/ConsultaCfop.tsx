import { useEffect } from 'react'
import { ArrowLeft, BookOpen, ExternalLink, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { CtaButton } from '@/components/CtaButton'
import { CFOP_APP_URL, CFOP_URL } from '@/lib/constants'

const CFOP_PAGE_TITLE = 'Consulta de CFOP — 619 códigos vigentes da tabela oficial | ibisoft'
const CFOP_PAGE_DESCRIPTION =
  'Consulte os 619 códigos de CFOP vigentes da tabela oficial do Portal da NF-e. Busque por código, por palavra ou pela situação da operação.'

/**
 * Página de entrada da Consulta de CFOP no site institucional.
 *
 * A ferramenta em si é um site estático publicado em subdomínio próprio
 * (https://cfop.ibisoft.com.br), com uma página por código e sitemap completo.
 * Esta página existe para dar ao link um destino interno com título, texto e
 * botão — e para o subdomínio receber um link de dentro do domínio principal.
 */
export default function ConsultaCfop() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = CFOP_PAGE_TITLE

    let metaDescription = document.querySelector('meta[name="description"]')
    const createdMeta = !metaDescription
    if (!metaDescription) {
      metaDescription = document.createElement('meta')
      metaDescription.setAttribute('name', 'description')
      document.head.appendChild(metaDescription)
    }
    const previousDescription = metaDescription.getAttribute('content')
    metaDescription.setAttribute('content', CFOP_PAGE_DESCRIPTION)

    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', 'https://www.ibisoft.com.br/consulta-cfop')

    return () => {
      document.title = previousTitle
      if (previousDescription !== null) {
        metaDescription?.setAttribute('content', previousDescription)
      }
      if (createdMeta) metaDescription?.remove()
    }
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-16">
      <div className="container mx-auto px-4 md:px-6 max-w-5xl">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-primary transition-colors gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Início
          </Link>
        </div>

        <article className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-xs mb-4">
            <BookOpen className="h-3.5 w-3.5" /> Tabela oficial do Portal da NF-e
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">
            Consulta de CFOP
          </h1>

          <p className="text-slate-600 mt-4 text-base md:text-lg leading-relaxed max-w-2xl">
            Consulte os 619 códigos de CFOP vigentes da tabela oficial do Portal da NF-e. Busque por
            código, por palavra ou pela situação da operação.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-8">
            <CtaButton
              to={CFOP_URL}
              target="_blank"
              rel="noopener"
              size="lg"
              className="font-semibold"
            >
              Abrir a consulta de CFOP
            </CtaButton>

            <Button asChild variant="outline" size="lg" className="gap-2">
              <a href={CFOP_APP_URL} target="_blank" rel="noopener">
                <ExternalLink className="h-4 w-4" />
                Usar no celular, sem internet
              </a>
            </Button>
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center gap-2 text-slate-900 font-semibold mb-1.5">
                <Search className="h-4 w-4 text-primary" aria-hidden="true" />
                Busca por código ou palavra
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Encontre o código pelo número ou pela descrição da operação — devolução, conserto,
                transferência, brinde e as demais situações.
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-slate-900 font-semibold mb-1.5">
                <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                Descrição oficial
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Título e nota explicativa do Anexo II do Convênio SINIEF, uma página para cada um
                dos 619 códigos vigentes.
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-slate-900 font-semibold mb-1.5">
                <ExternalLink className="h-4 w-4 text-primary" aria-hidden="true" />
                Funciona offline
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                A versão para celular guarda a tabela no aparelho e continua consultável onde não há
                sinal.
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}
