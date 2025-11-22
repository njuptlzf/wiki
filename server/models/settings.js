const Model = require('objection').Model
const _ = require('lodash')

/* global WIKI */

/**
 * Settings model
 */
module.exports = class Setting extends Model {
  static get tableName() { return 'settings' }
  static get idColumn() { return 'key' }

  static get jsonSchema () {
    return {
      type: 'object',
      required: ['key'],

      properties: {
        key: {type: 'string'},
        createdAt: {type: 'string'},
        updatedAt: {type: 'string'}
      }
    }
  }

  static get jsonAttributes() {
    return ['value']
  }

  $beforeUpdate() {
    this.updatedAt = new Date().toISOString()
  }
  $beforeInsert() {
    this.updatedAt = new Date().toISOString()
  }

  static async getConfig(retryCount = 0) {
    try {
      const settings = await WIKI.models.settings.query()
      if (settings.length > 0) {
        const config = _.reduce(settings, (res, val, key) => {
          _.set(res, val.key, (_.has(val.value, 'v')) ? val.value.v : val.value)
          return res
        }, {})

        WIKI.logger.debug(`Successfully loaded ${settings.length} configuration settings from DB`)
        return config
      } else {
        WIKI.logger.warn('No configuration settings found in database')
        return false
      }
    } catch (err) {
      WIKI.logger.error(`Failed to load configuration from DB (attempt ${retryCount + 1}): ${err.message}`)

      // 如果是连接问题且重试次数小于3，则重试
      if (retryCount < 3 && (err.message.includes('Unable to acquire a connection') || err.code === 'SQLITE_BUSY' || err.code === 'SQLITE_LOCKED')) {
        WIKI.logger.info(`Retrying configuration load in 100ms...`)
        await new Promise(resolve => setTimeout(resolve, 100))
        return this.getConfig(retryCount + 1)
      }

      // 如果重试失败，返回false让系统使用默认配置
      WIKI.logger.error('Configuration load failed after retries, using defaults')
      return false
    }
  }
}
