migrate(
  (app) => {
    // Migration 0120: cria crm_products (matriz de preço). Entra VAZIA de propósito:
    // o playbook não autoriza publicar os valores relatados como tabela oficial.
    const collection = new Collection({
      name: 'crm_products',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'kind',
          type: 'select',
          required: true,
          values: [
            'licenca',
            'mensalidade',
            'implantacao',
            'treinamento',
            'migracao',
            'integracao',
            'forca_vendas',
            'servico',
          ],
          maxSelect: 1,
        },
        {
          name: 'unit',
          type: 'select',
          values: ['usuario', 'estacao', 'cnpj', 'hora', 'projeto', 'mes'],
          maxSelect: 1,
        },
        { name: 'unit_price', type: 'number', min: 0 },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['a_validar', 'aprovado', 'descontinuado'],
          maxSelect: 1,
        },
        { name: 'approved_by', type: 'text' },
        { name: 'approved_at', type: 'date' },
        { name: 'notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_crm_products_status ON crm_products (status, kind)'],
    })

    app.save(collection)
    console.log('[migration 0120] crm_products criada (vazia por decisão de negócio).')
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('crm_products'))
    console.log('[migration 0120] crm_products removida.')
  },
)
