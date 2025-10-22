exports.up = async knex => {
  // 创建AI模型表
  await knex.schema.createTable('ai_models', table => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'))
    table.string('name', 100).notNullable()
    table.text('api_key_encrypted').notNullable()
    table.string('base_url', 255).notNullable()
    table.string('model', 100).notNullable()
    table.boolean('is_enabled').defaultTo(false)
    table.boolean('test_passed').defaultTo(false)
    table.timestamp('created_at').defaultTo(knex.fn.now())
    table.timestamp('updated_at').defaultTo(knex.fn.now())

    // 添加索引以提高查询性能
    table.index(['is_enabled', 'test_passed'])
    table.index('created_at')
  })

  // 创建唯一约束确保单模型启用
  await knex.raw(`
    CREATE UNIQUE INDEX idx_ai_models_enabled
    ON ai_models (is_enabled)
    WHERE is_enabled = true
  `)
}

exports.down = async knex => {
  // 删除唯一约束
  await knex.raw('DROP INDEX IF EXISTS idx_ai_models_enabled')

  // 删除AI模型表
  await knex.schema.dropTableIfExists('ai_models')
}
