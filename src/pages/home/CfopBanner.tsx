import { BookOpen } from 'lucide-react'
import { CtaButton } from '@/components/CtaButton'
import { CFOP_URL } from '@/lib/constants'

/**
 * Faixa de divulgação da Consulta de CFOP na home.
 *
 * O conteúdo é renderizado no DOM (não em canvas nem em imagem) e o link é um
 * <a href> real para o subdomínio: é dele que o rastreador do Google sai para
 * descobrir as 619 páginas de código publicadas em cfop.ibisoft.com.br.
 */
export function CfopBanner() {
  return (
    <section className="bg-white py-14 lg:py-20 border-y border-slate-200" id="consulta-de-cfop">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-2 flex flex-col space-y-4">
            <div className="inline-flex w-fit items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary font-medium text-xs">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Ferramenta gratuita
            </div>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-slate-900 leading-tight">
              Consulta de CFOP
            </h2>
            <p className="text-base md:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Consulte os 619 códigos de CFOP vigentes da tabela oficial do Portal da NF-e. Busque
              por código, por palavra ou pela situação da operação.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-stretch">
            <CtaButton
              to={CFOP_URL}
              target="_blank"
              rel="noopener"
              size="lg"
              className="font-semibold"
            >
              Abrir a consulta de CFOP
            </CtaButton>
            <p className="text-xs text-slate-500 sm:max-w-[12rem] lg:max-w-none">
              Sem cadastro. Funciona no celular mesmo sem internet.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
