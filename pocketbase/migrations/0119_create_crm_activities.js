migrate(
  (app) => {
    // Migration 0119: cria crm_activities (ligação, e-mail, reunião, follow-up — toda atividade tem data e dono)
    const accountsId = app.findCollectionByNameOrId('crm_accounts').id
    const contactsId = app.findCollectionByNameOrId('crm_contacts').id
    const opportunitiesId = app.findCollectionByNameOrId('crm_opportunities').id

    const collection = new Collection({
      name: 'crm_activities',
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
          name: 'opportunity',
          type: 'relation',
          collectionId: opportunitiesId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'contact',
          type: 'relation',
          collectionId: contactsId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'type',
          type: 'select',
          required: true,
          values: [
            'ligacao',
            'email',
            'whatsapp',
            'linkedin',
            'reuniao',
            'demo',
            'proposta',
            'visita',
            'tarefa',
          ],
          maxSelect: 1,
        },
        { name: 'subject', type: 'text', required: true },
        { name: 'due_date', type: 'date', required: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pendente', 'feito', 'cancelado'],
          maxSelect: 1,
        },
        { name: 'outcome', type: 'text' },
        {
          name: 'owner',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_crm_act_status_due ON crm_activities (status, due_date)',
        'CREATE INDEX idx_crm_act_account ON crm_activities (account)',
        'CREATE INDEX idx_crm_act_opp ON crm_activities (opportunity)',
      ],
    })

    app.save(collection)
    console.log('[migration 0119] crm_activities criada.')
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('crm_activities'))
    console.log('[migration 0119] crm_activities removida.')
  },
)
