migrate(
  (app) => {
    // Migration 0118: cria crm_opportunities (funil de 9 etapas do playbook + perdido)
    const accountsId = app.findCollectionByNameOrId('crm_accounts').id
    const contactsId = app.findCollectionByNameOrId('crm_contacts').id
    const leadsId = app.findCollectionByNameOrId('leads').id

    const collection = new Collection({
      name: 'crm_opportunities',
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
          name: 'primary_contact',
          type: 'relation',
          collectionId: contactsId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'title', type: 'text', required: true },
        {
          name: 'stage',
          type: 'select',
          required: true,
          values: [
            'conta_alvo',
            'primeiro_contato',
            'qualificacao',
            'descoberta',
            'diagnostico_tecnico',
            'demo_valor',
            'proposta',
            'negociacao',
            'ganho_implantacao',
            'perdido',
          ],
          maxSelect: 1,
        },
        { name: 'pain', type: 'text' },
        { name: 'impact', type: 'text' },
        {
          name: 'urgency',
          type: 'select',
          values: ['imediata', 'proximo_trimestre', 'sem_prazo', 'nao_informado'],
          maxSelect: 1,
        },
        { name: 'technical_requirements', type: 'text' },
        { name: 'bant_budget', type: 'text' },
        { name: 'bant_authority', type: 'text' },
        { name: 'bant_need', type: 'text' },
        { name: 'bant_timing', type: 'text' },
        { name: 'gpct_goal', type: 'text' },
        { name: 'gpct_plan', type: 'text' },
        { name: 'gpct_challenges', type: 'text' },
        { name: 'gpct_timeline', type: 'text' },
        { name: 'value_recurring', type: 'number', min: 0 },
        { name: 'value_setup', type: 'number', min: 0 },
        { name: 'probability', type: 'number', min: 0, max: 100, onlyInt: true },
        { name: 'expected_close', type: 'date' },
        {
          name: 'source_lead',
          type: 'relation',
          collectionId: leadsId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'owner',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'next_step', type: 'text' },
        { name: 'next_step_date', type: 'date' },
        {
          name: 'next_step_owner',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'risk', type: 'text' },
        {
          name: 'loss_reason',
          type: 'select',
          values: [
            'preco',
            'aderencia_tecnica',
            'timing',
            'concorrente',
            'sem_decisao',
            'desistencia',
            'outro',
          ],
          maxSelect: 1,
        },
        { name: 'competitor', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_crm_opp_stage ON crm_opportunities (stage, expected_close)',
        'CREATE INDEX idx_crm_opp_account ON crm_opportunities (account)',
        'CREATE INDEX idx_crm_opp_nextstep ON crm_opportunities (next_step_date)',
      ],
    })

    app.save(collection)
    console.log('[migration 0118] crm_opportunities criada.')
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('crm_opportunities'))
    console.log('[migration 0118] crm_opportunities removida.')
  },
)
