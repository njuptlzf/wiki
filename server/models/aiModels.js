/* global WIKI */

const _ = require('lodash')
const Model = require('objection').Model
const validate = require('validate.js')
const crypto = require('crypto')

/**
 * AI Models model
 */
module.exports = class AIModel extends Model {
  static get tableName() { return 'ai_models' }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['name', 'apiKey', 'baseUrl', 'model'],

      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string', minLength: 1, maxLength: 100 },
        apiKey: { type: 'string', minLength: 1, maxLength: 1000 },
        baseUrl: { type: 'string', minLength: 1, maxLength: 255 },
        model: { type: 'string', minLength: 1, maxLength: 100 },
        isEnabled: { type: 'boolean', default: false },
        testPassed: { type: 'boolean', default: false },
        createdAt: { type: 'string' },
        updatedAt: { type: 'string' }
      }
    }
  }

  static get relationMappings() {
    // AI模型暂时不需要关联关系
    return {}
  }

  async $beforeUpdate(opt, context) {
    await super.$beforeUpdate(opt, context)
    this.updatedAt = new Date().toISOString()
  }

  async $beforeInsert(context) {
    await super.$beforeInsert(context)
    this.createdAt = new Date().toISOString()
    this.updatedAt = new Date().toISOString()

    // 加密API密钥
    if (this.apiKey) {
      this.apiKeyEncrypted = this.encryptApiKey(this.apiKey)
    }
  }

  // ------------------------------------------------
  // Instance Methods
  // ------------------------------------------------

  /**
   * 加密API密钥
   */
  encryptApiKey(apiKey) {
    if (!WIKI.config.ai?.security?.encryptApiKeys) {
      return apiKey
    }

    const algorithm = 'aes-256-gcm'
    const key = Buffer.from(WIKI.config.sessionSecret.substring(0, 32).padEnd(32, '0'))
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipher(algorithm, key)
    cipher.setAAD(Buffer.from('aimodel'))

    let encrypted = cipher.update(apiKey, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    const authTag = cipher.getAuthTag()

    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
  }

  /**
   * 解密API密钥
   */
  decryptApiKey() {
    if (!this.apiKeyEncrypted || !WIKI.config.ai?.security?.encryptApiKeys) {
      return this.apiKeyEncrypted || ''
    }

    try {
      const algorithm = 'aes-256-gcm'
      const key = Buffer.from(WIKI.config.sessionSecret.substring(0, 32).padEnd(32, '0'))

      const [ivHex, authTagHex, encrypted] = this.apiKeyEncrypted.split(':')
      const iv = Buffer.from(ivHex, 'hex')
      const authTag = Buffer.from(authTagHex, 'hex')

      const decipher = crypto.createDecipher(algorithm, key)
      decipher.setAuthTag(authTag)
      decipher.setAAD(Buffer.from('aimodel'))

      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')

      return decrypted
    } catch (err) {
      WIKI.logger.error(`Failed to decrypt API key for model ${this.id}: ${err.message}`)
      return ''
    }
  }

  /**
   * 获取API密钥预览（前4位+后4位）
   */
  getApiKeyPreview() {
    const apiKey = this.decryptApiKey()
    if (apiKey.length <= 8) {
      return apiKey
    }
    return `${apiKey.substring(0, 4)}****${apiKey.substring(apiKey.length - 4)}`
  }

  /**
   * 测试模型连接
   */
  async testConnection() {
    try {
      const apiKey = this.decryptApiKey()
      if (!apiKey) {
        return {
          success: false,
          message: 'API密钥无效或无法解密'
        }
      }

      const testPrompt = WIKI.config.ai?.test?.prompt || '你是哪家大模型，是否连接成功？'
      const timeout = WIKI.config.ai?.test?.timeout || 30000

      // 这里应该实现实际的API调用逻辑
      // 由于不同AI提供商的API格式不同，这里只是模拟测试
      const response = await this.callAIModel(apiKey, testPrompt, timeout)

      return {
        success: true,
        message: '连接测试成功',
        modelInfo: response.modelInfo || '模型连接正常'
      }
    } catch (err) {
      return {
        success: false,
        message: `连接测试失败: ${err.message}`
      }
    }
  }

  /**
    * 调用AI模型API（抽象方法，具体实现在子类中）
    */
   async callAIModel(apiKey, prompt, timeout) {
     // 使用全局AI服务进行API调用
     if (global.WIKI && global.WIKI.services && global.WIKI.services.AIService) {
       const aiService = global.WIKI.services.AIService
       const result = await aiService.testConnection(this)
       return result
     } else {
       // 降级处理：简单的HTTP请求测试
       return await this.fallbackTestConnection(apiKey, prompt, timeout)
     }
   }

   /**
    * 降级连接测试方法
    */
   async fallbackTestConnection(apiKey, prompt, timeout) {
     try {
       const axios = require('axios')

       // 构建测试请求（假设OpenAI格式）
       const testPayload = {
         model: this.model,
         messages: [{ role: 'user', content: prompt }],
         max_tokens: 50,
         temperature: 0
       }

       const response = await axios.post(`${this.baseUrl}/chat/completions`, testPayload, {
         headers: {
           'Authorization': `Bearer ${apiKey}`,
           'Content-Type': 'application/json'
         },
         timeout: timeout || 30000
       })

       return {
         success: true,
         message: '连接测试成功',
         modelInfo: response.data.model || this.model
       }
     } catch (err) {
       return {
         success: false,
         message: `连接测试失败: ${err.message}`
       }
     }
   }

  // ------------------------------------------------
  // Static Methods
  // ------------------------------------------------

  /**
   * 获取所有AI模型
   */
  static async getModels() {
    return this.query().orderBy('createdAt', 'desc')
  }

  /**
   * 获取启用的AI模型
   */
  static async getEnabledModel() {
    return this.query().findOne({ isEnabled: true })
  }

  /**
   * 创建新模型
   */
  static async createModel(modelData) {
    // 输入验证
    const validation = validate(modelData, {
      name: {
        presence: { allowEmpty: false },
        length: { minimum: 1, maximum: 100 }
      },
      apiKey: {
        presence: { allowEmpty: false },
        length: { minimum: 1, maximum: 1000 }
      },
      baseUrl: {
        presence: { allowEmpty: false },
        length: { minimum: 1, maximum: 255 }
      },
      model: {
        presence: { allowEmpty: false },
        length: { minimum: 1, maximum: 100 }
      }
    }, { format: 'flat' })

    if (validation && validation.length > 0) {
      throw new WIKI.Error.InputInvalid(validation[0])
    }

    // 检查模型名称是否重复
    const existingModel = await this.query().findOne({ name: modelData.name })
    if (existingModel) {
      throw new WIKI.Error.InputInvalid('模型名称已存在')
    }

    // 如果启用了新模型，先禁用其他模型
    if (modelData.isEnabled) {
      await this.query().patch({ isEnabled: false })
    }

    return this.query().insert(modelData)
  }

  /**
   * 更新模型
   */
  static async updateModel(id, modelData) {
    const model = await this.query().findById(id)
    if (!model) {
      throw new WIKI.Error.InputInvalid('模型不存在')
    }

    // 如果要启用这个模型，先禁用其他模型
    if (modelData.isEnabled && !model.isEnabled) {
      await this.query().patch({ isEnabled: false })
    }

    return model.$query().patchAndFetch(modelData)
  }

  /**
   * 删除模型
   */
  static async deleteModel(id) {
    const model = await this.query().findById(id)
    if (!model) {
      throw new WIKI.Error.InputInvalid('模型不存在')
    }

    if (model.isEnabled) {
      throw new WIKI.Error.InputInvalid('无法删除启用的模型，请先禁用')
    }

    return this.query().deleteById(id)
  }

  /**
   * 启用模型
   */
  static async enableModel(id) {
    const model = await this.query().findById(id)
    if (!model) {
      throw new WIKI.Error.InputInvalid('模型不存在')
    }

    if (!model.testPassed) {
      throw new WIKI.Error.InputInvalid('模型测试未通过，无法启用')
    }

    // 先禁用所有模型
    await this.query().patch({ isEnabled: false })

    // 启用指定模型
    return model.$query().patchAndFetch({ isEnabled: true })
  }

  /**
   * 禁用模型
   */
  static async disableModel(id) {
    const model = await this.query().findById(id)
    if (!model) {
      throw new WIKI.Error.InputInvalid('模型不存在')
    }

    return model.$query().patchAndFetch({ isEnabled: false })
  }
}