/* global WIKI */

/**
 * AI模块 - 处理AI模型配置管理和连接测试
 */
const Module = require('../base')
const Model = require('../../models/aiModels')
const AIService = require('./aiService')

module.exports = class AIModule extends Module {
  constructor() {
    super({
      name: 'ai',
      dependencies: ['database'],
      provides: ['ai']
    })
  }

  async initialize() {
    // 注册AI模型到全局WIKI对象
    WIKI.models = WIKI.models || {}
    WIKI.models.AIModel = Model

    // 初始化AI服务
    WIKI.services = WIKI.services || {}
    WIKI.services.AIService = new AIService()

    // 确保数据库表存在
    await this.ensureDatabaseTables()
  }

  async ensureDatabaseTables() {
    try {
      // 检查表是否存在，不存在则创建
      const hasTable = await WIKI.db.schema.hasTable('ai_models')
      if (!hasTable) {
        await WIKI.db.schema.createTable('ai_models', table => {
          table.uuid('id').primary()
          table.string('name', 100).notNullable()
          table.text('api_key_encrypted').notNullable()
          table.string('base_url', 255).notNullable()
          table.string('model', 100).notNullable()
          table.boolean('is_enabled').defaultTo(false)
          table.boolean('test_passed').defaultTo(false)
          table.timestamp('created_at').defaultTo(WIKI.db.fn.now())
          table.timestamp('updated_at').defaultTo(WIKI.db.fn.now())

          // 确保单模型启用的约束
          table.unique(['is_enabled'], {
            indexName: 'idx_ai_models_enabled',
            predicate: WIKI.db.client.config.client === 'sqlite3' ?
              null :
              WIKI.db.where('is_enabled', true)
          })
        })
        WIKI.logger.info('Created ai_models table')
      }
    } catch (err) {
      WIKI.logger.error('Failed to ensure AI models table exists:', err)
      throw err
    }
  }

  async activated() {
    WIKI.logger.info('AI Module activated successfully')
  }

  async deactivated() {
    WIKI.logger.info('AI Module deactivated')
  }
}
