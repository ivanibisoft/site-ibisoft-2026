migrate(
  (app) => {
    // Migration 0121: cria crm_client_months — lançamento mensal do controle "Saúde dos Clientes".
    //
    // DUAS GRANDEZAS POR CLIENTE E POR MÊS, NUNCA MISTURADAS:
    //   client_revenue = faturamento do CLIENTE dentro do sistema ibisoft (indica uso)
    //   our_revenue    = quanto a ibisoft cobrou dele no mês (nossa receita)
    //
    // POR QUE TEXT E NÃO NUMBER: em PocketBase um campo `number` vazio é gravado como 0,
    // e isso destruiria a distinção que sustenta todo o controle —
    //   "não faturou" (lançado como 0) x "ainda não lancei" (em branco).
    // Como texto, o vazio é "" (não lançado) e o zero é "0.00" (não faturou).
    // O hook client_health_service.js normaliza o formato na gravação; o front lê
    // com parseMoney (vazio → null, "0.00" → 0).
    const accountsId = app.findCollectionByNameOrId('crm_accounts').id

    const collection = new Collection({
      name: 'crm_client_months',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'account',
          type: 'relation',
          required: true,
          collectionId: accountsId,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: 'month',
          type: 'text',
          required: true,
          max: 7,
          pattern: '^\\d{4}-(0[1-9]|1[0-2])$',
        },
        { name: 'client_revenue', type: 'text', max: 20 },
        { name: 'our_revenue', type: 'text', max: 20 },
        { name: 'notes', type: 'text', max: 500 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_crm_client_months_account_month ON crm_client_months (account, month)',
        'CREATE INDEX idx_crm_client_months_month ON crm_client_months (month)',
      ],
    })

    app.save(collection)
    console.log(
      '[migration 0121] crm_client_months criada (faturamento do cliente x receita ibisoft).',
    )
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('crm_client_months'))
    console.log('[migration 0121] crm_client_months removida.')
  },
)
