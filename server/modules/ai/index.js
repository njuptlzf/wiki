/* global WIKI */

/**
 * AI模块 - 处理AI模型配置管理和连接测试
 */
const _ = require('lodash')
const Model = require('../../models/aiModels')
const AIService = require('./aiService')

module.exports = class AIModule {
  constructor() {
    WIKI.logger.info('AI Module: Constructor called')
  }

  async initialize() {
    WIKI.logger.info('AI Module: Initializing...')
    WIKI.logger.info('AI Module: Checking WIKI.db:', !!WIKI.db)
    WIKI.logger.info('AI Module: Checking WIKI.db.schema:', !!(WIKI.db && WIKI.db.schema))
    try {
      // 检查数据库依赖
      if (!WIKI.db || !WIKI.db.schema) {
        WIKI.logger.error('AI Module: Database check failed - WIKI.db:', !!WIKI.db, 'WIKI.db.schema:', !!(WIKI.db && WIKI.db.schema))
        throw new Error('Database not initialized. AI Module requires database dependency.')
      }

      // 注册AI模型到全局WIKI对象
      WIKI.models = WIKI.models || {}
      WIKI.models.AIModel = Model

      // 初始化AI服务
      WIKI.services = WIKI.services || {}
      WIKI.services.AIService = new AIService()

      // 确保数据库表存在
      await this.ensureDatabaseTables()
      WIKI.logger.info('AI Module: Initialized successfully')
    } catch (err) {
      WIKI.logger.error('AI Module: Initialization failed:', err.message)
      throw err
    }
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

          // 确保单模型启用的约束 - SQLite不支持部分唯一索引
          if (WIKI.db.client.config.client !== 'sqlite3') {
            table.unique(['is_enabled'], {
              indexName: 'idx_ai_models_enabled',
              predicate: WIKI.db.where('is_enabled', true)
            })
          }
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
