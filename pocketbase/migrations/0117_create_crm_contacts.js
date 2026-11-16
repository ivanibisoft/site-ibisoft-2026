migrate(
  (app) => {
    // Migration 0117: cria crm_contacts (pessoas dentro da conta, com papel na decisão)
    const accountsId = app.findCollectionByNameOrId('crm_accounts').id

    const collection = new Collection({
      name: 'crm_contacts',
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
        { name: 'name', type: 'text', required: true },
        { name: 'role_title', type: 'text' },
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text', max: 40 },
        { name: 'linkedin', type: 'text', max: 300 },
        {
          name: 'decision_role',
          type: 'select',
          values: [
            'decisor_economico',
            'patrocinador',
            'usuario_chave',
            'tecnico_ti',
            'influenciador',
            'gatekeeper',
          ],
          maxSelect: 1,
        },
        {
          name: 'influence',
          type: 'select',
          values: ['alta', 'media', 'baixa'],
          maxSelect: 1,
        },
        { name: 'notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_crm_contacts_account ON crm_contacts (account)',
        'CREATE INDEX idx_crm_contacts_name ON crm_contacts (name)',
      ],
    })

    app.save(collection)
    console.log('[migration 0117] crm_contacts criada.')
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('crm_contacts'))
    console.log('[migration 0117] crm_contacts removida.')
  },
)
