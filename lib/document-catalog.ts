export type DocumentKind = 'albaran' | 'factura' | 'factura_rectificativa' | 'pedido' | 'ticket'

export type CompanyId =
  | 'auto'
  | 'semillas-iluro'
  | 'poleplants'
  | 'mas-de-valero'
  | 'corma'
  | 'sileva'
  | 'cactus-elche'
  | 'javadoplant'
  | 'viveros-levante'
  | 'generic'

export type DocumentSample = {
  id: string
  kind: DocumentKind
  company: Exclude<CompanyId, 'auto' | 'generic'>
  companyLabel: string
  file: string
  label: string
}

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, string> = {
  albaran: 'Albarán',
  factura: 'Factura',
  factura_rectificativa: 'Factura rectificativa',
  pedido: 'Pedido',
  ticket: 'Ticket',
}

export const COMPANY_LABELS: Record<Exclude<CompanyId, 'auto'>, string> = {
  'semillas-iluro': 'Semillas Iluro',
  poleplants: 'Poleplants',
  'mas-de-valero': 'Viveros Mas de Valero',
  corma: 'Corma',
  sileva: 'Sileva',
  'cactus-elche': 'Cactus Elche',
  javadoplant: 'Javadoplant',
  'viveros-levante': 'Viveros del Levante',
  generic: 'Genérica',
}

export const DOCUMENT_SAMPLES: DocumentSample[] = [{
  id: 'iluro-demo', kind: 'albaran', company: 'semillas-iluro',
  companyLabel: 'Semillas Iluro', file: '/iluro/albaran-demo.pdf',
  label: 'Albarán ficticio de Semillas Iluro',
}]

export type ParseHints = {
  kind?: DocumentKind | 'auto'
  company?: CompanyId
}

export type ParsedDocumentLine = {
  product: string
  qty: number
  unit: string
  status: 'Confirmado' | 'Revisar' | 'Crear ficha'
  code?: string
  barcode?: string
  matchedProductId?: string
}

export type ParsedDocument = {
  kind: DocumentKind
  supplier: string
  albaranNumber: string
  deliveryDate: string
  lines: ParsedDocumentLine[]
  rawText: string
  templateId: string
  templateLabel: string
}
