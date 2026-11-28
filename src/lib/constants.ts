export const WHATSAPP_URL =
  'https://wa.me/5541991166264?text=Olá%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20ERP%20da%20ibisoft.'

/** Hub de consultas fiscais — reúne CFOP e, em breve, rejeições de NF-e e CT-e */
export const CONSULTAS_URL = 'https://consultas.ibisoft.com.br/'

/** Consulta de CFOP — site estático publicado em consultas.ibisoft.com.br/cfop/ (619 códigos + app offline) */
export const CFOP_URL = 'https://consultas.ibisoft.com.br/cfop/'
export const CFOP_APP_URL = 'https://consultas.ibisoft.com.br/cfop/app/'

export const CNPJ_NUMBER = '78.761.285/0001-70'
export const COMPANY_RAZAO_SOCIAL = 'IBISOFT - TECNOLOGIA DA INFORMAÇÃO LTDA'
export const CNPJ_MINHA_RECEITA_URL = 'https://minhareceita.org/78.761.285-0001-70'
// Mantemos o alias para retrocompatibilidade caso algum módulo ainda o importe
export const CNPJ_RECEITA_FEDERAL_URL = CNPJ_MINHA_RECEITA_URL
export const CNPJ_TOOLTIP_TEXT =
  'Consulte os dados cadastrais e o cartão CNPJ oficial da ibisoft. Clique para ver os detalhes.'

import {
  Building2,
  Globe2,
  Briefcase,
  Factory,
  Dna,
  LayoutGrid,
  BarChart3,
  Package,
  ShoppingCart,
  ShieldCheck,
  Users,
  Box,
  Warehouse,
  TrendingUp,
  Truck,
  Wrench,
  Bot,
  Calculator,
  Wallet,
  Landmark,
  Timer,
} from 'lucide-react'

export const SEGMENTS = [
  {
    id: 'atacadista-distribuidora',
    title: 'Atacadista e Distribuidora',
    icon: Building2,
    desc: 'Gestão integrada de compras, armazenagem, vendas e entregas.',
  },
  {
    id: 'comercio-exterior',
    title: 'Comércio Exterior',
    icon: Globe2,
    desc: 'Controle de importação, exportação e câmbio.',
  },
  {
    id: 'servicos',
    title: 'Serviços',
    icon: Briefcase,
    desc: 'Gestão de contratos, horas e faturamento.',
  },
  {
    id: 'industria',
    title: 'Indústria',
    icon: Factory,
    desc: 'Controle de produção, PCP e custos.',
  },
  {
    id: 'genetica-animal',
    title: 'Genética Animal',
    icon: Dna,
    desc: 'Rastreabilidade e gestão de rebanhos.',
  },
  {
    id: 'outros',
    title: 'Outros Segmentos',
    icon: LayoutGrid,
    desc: 'Soluções adaptáveis ao seu negócio.',
  },
]

export const FUNCTIONALITIES = [
  {
    id: 'visao-geral',
    title: 'Visão Geral',
    icon: BarChart3,
    desc: 'BI integrado para tomada de decisão.',
  },
  {
    id: 'pessoas',
    title: 'Pessoas',
    icon: Users,
    desc: 'Controle de RH, ponto e folha de pagamento.',
  },
  {
    id: 'produtos',
    title: 'Produtos',
    icon: Box,
    desc: 'Cadastro, precificação e catálogos.',
  },
  {
    id: 'comercio-exterior',
    title: 'Comércio Exterior',
    icon: Globe2,
    desc: 'Controle de importação, exportação e câmbio.',
  },
  {
    id: 'compras',
    title: 'Compras',
    icon: ShoppingCart,
    desc: 'Cotações, pedidos e fornecedores.',
  },
  {
    id: 'estoque',
    title: 'Estoque',
    icon: Package,
    desc: 'Rastreabilidade, lotes e validade.',
  },
  {
    id: 'armazenagem',
    title: 'Armazenagem',
    icon: Warehouse,
    desc: 'Controle de galpões e endereçamento.',
  },
  {
    id: 'comercial',
    title: 'Comercial',
    icon: TrendingUp,
    desc: 'Vendas, metas e relacionamento.',
  },
  {
    id: 'tributacao',
    title: 'Tributação',
    icon: Calculator,
    desc: 'Impostos, notas fiscais e compliance.',
  },
  {
    id: 'comissoes',
    title: 'Comissões',
    icon: Wallet,
    desc: 'Regras de comissionamento e apuração.',
  },
  {
    id: 'logistica',
    title: 'Logística',
    icon: Truck,
    desc: 'Roteirização, fretes e entregas.',
  },
  {
    id: 'servicos',
    title: 'Serviços',
    icon: Wrench,
    desc: 'Contratos, ordens de serviço e horas.',
  },
  {
    id: 'producao',
    title: 'Produção',
    icon: Factory,
    desc: 'PCP, ordens de produção e insumos.',
  },
  {
    id: 'financeiro',
    title: 'Financeiro',
    icon: Landmark,
    desc: 'Controle de fluxo de caixa, contas a pagar e receber.',
  },
  {
    id: 'produtividade',
    title: 'Produtividade',
    icon: Timer,
    desc: 'Agendas, tarefas e comunicação.',
  },
  {
    id: 'assistente-pessoal',
    title: 'Assistente Pessoal',
    icon: Bot,
    desc: 'IA para automatizar o dia a dia.',
  },
  {
    id: 'seguranca-informacao',
    title: 'Segurança da Informação',
    icon: ShieldCheck,
    desc: 'LGPD, backups e controle de acesso.',
  },
]

export const TESTIMONIALS = [
  {
    quote:
      'A ibisoft transformou nossa operação. Reduzimos custos logísticos em 15% já no primeiro trimestre de implantação do ERP Empresas.',
    author: 'Carlos Mendonça',
    role: 'Diretor de Operações, Distribuidora XYZ',
    image: 'https://img.usecurling.com/ppl/thumbnail?gender=male&seed=1',
  },
  {
    quote:
      'O módulo de comércio exterior nos deu a visibilidade e agilidade que faltava para escalar nossas exportações com segurança.',
    author: 'Ana Silveira',
    role: 'CEO, Global Trade S/A',
    image: 'https://img.usecurling.com/ppl/thumbnail?gender=female&seed=2',
  },
  {
    quote:
      'Suporte impecável e implantação sem dores de cabeça. Recomendo para qualquer indústria que busca modernização.',
    author: 'Roberto Justus',
    role: 'Gerente Industrial, Indústria Alfa',
    image: 'https://img.usecurling.com/ppl/thumbnail?gender=male&seed=3',
  },
]
