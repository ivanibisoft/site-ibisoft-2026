migrate(
  (app) => {
    // Migration 0116: cria crm_accounts (contas comerciais: prospect, cliente, ex-cliente, parceiro, contador)
    // Base: Playbook Comercial ibisoft (cap. 5 e 6, Anexo C). Nenhuma coleção existente é alterada.
    const segmentsId = app.findCollectionByNameOrId('segments').id

    const collection = new Collection({
      name: 'crm_accounts',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'legal_name', type: 'text' },
        { name: 'cnpj', type: 'text', max: 18 },
        {
          name: 'segment',
          type: 'relation',
          collectionId: segmentsId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'city', type: 'text' },
        { name: 'state', type: 'text', max: 2 },
        { name: 'website', type: 'text', max: 300 },
        {
          name: 'size_hint',
          type: 'select',
          values: ['micro', 'pequena', 'media', 'grande', 'nao_sei'],
          maxSelect: 1,
        },
        { name: 'erp_current', type: 'text' },
        {
          name: 'lifecycle',
          type: 'select',
          required: true,
          values: ['prospect', 'cliente', 'ex_cliente', 'parceiro', 'contador'],
          maxSelect: 1,
        },
        { name: 'client_since', type: 'date' },
        { name: 'mrr', type: 'number', min: 0 },
        {
          name: 'health',
          type: 'select',
          values: ['saudavel', 'atencao', 'risco', 'em_risco'],
          maxSelect: 1,
        },
        { name: 'next_review', type: 'date' },
        {
          name: 'source',
          type: 'select',
          required: true,
          values: [
            'base_atual',
            'indicacao',
            'rede_ivan',
            'contador',
            'associacao',
            'lista_icp',
            'inbound_site',
            'evento',
            'whatsapp',
            'telefone',
            'email',
            'linkedin',
            'indicacao_espontanea',
            'outro',
          ],
          maxSelect: 1,
        },
        { name: 'source_detail', type: 'text' },
        { name: 'referrer_name', type: 'text' },
        { name: 'contact_consent', type: 'bool' },
        { name: 'consent_source', type: 'text' },
        { name: 'score_sector', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_impact', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_sponsor', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_information', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_timing', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_feasibility', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_investment', type: 'number', min: 0, max: 2, onlyInt: true },
        { name: 'score_total', type: 'number', min: 0, max: 14, onlyInt: true },
        {
          name: 'score_class',
          type: 'select',
          values: ['A', 'B', 'C'],
          maxSelect: 1,
        },
        {
          name: 'owner',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'notes', type: 'text' },
        { name: 'last_verified', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_crm_accounts_cnpj ON crm_accounts (cnpj) WHERE cnpj != ''",
        'CREATE INDEX idx_crm_accounts_name ON crm_accounts (name)',
        'CREATE INDEX idx_crm_accounts_class ON crm_accounts (score_class, lifecycle)',
        'CREATE INDEX idx_crm_accounts_review ON crm_accounts (lifecycle, next_review)',
      ],
    })

    app.save(collection)
    console.log('[migration 0116] crm_accounts criada.')
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('crm_accounts'))
    console.log('[migration 0116] crm_accounts removida.')
  },
)
