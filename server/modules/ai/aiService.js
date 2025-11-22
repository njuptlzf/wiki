/* global WIKI */

const axios = require('axios')
const https = require('https')
const OpenAI = require('openai')
const AIModel = require('../../models/aiModels');

/**
 * AI服务类 - 处理不同AI提供商的API调用
 */
class AIService {
  constructor() {
    this.httpClient = axios.create({
      timeout: 30000,
      httpsAgent: new https.Agent({
        rejectUnauthorized: false
      })
    })
    // 初始化OpenAI客户端
    this.openaiClients = new Map()
  }

  /**
   * 测试AI模型连接
   * @param {Object} model - AI模型配置
   * @returns {Object} 测试结果
   */
  async testConnection(model) {
    try {
      // 参数验证
      const validation = this.validateModelParameters(model)
      if (!validation.valid) {
        return {
          success: false,
          message: `参数验证失败: ${validation.error}`,
          error: validation.error,
          response: null
        }
      }

      const apiKey = AIModel.decryptApiKey(model.api_key_encrypted)
      if (!apiKey) {
        return {
          success: false,
          message: 'API密钥无效或无法解密',
          error: 'API密钥验证失败',
          response: null
        }
      }

      const testPrompt = WIKI.config.ai?.test?.prompt || '你是哪家大模型，是否连接成功？'
      const timeout = WIKI.config.ai?.test?.timeout || 30000

      // 预检查连接
      const precheck = await this.precheckConnection(model.base_url, timeout)
      if (!precheck.success) {
        return {
          success: false,
          message: `连接预检查失败: ${precheck.error}`,
          error: precheck.error,
          response: null
        }
      }

      // 根据模型的基础URL判断AI提供商
      const provider = this.detectProvider(model.base_url)

      let response
      switch (provider) {
        case 'openai':
          response = await this.testOpenAI(model, apiKey, testPrompt, timeout)
          break
        case 'claude':
          response = await this.testClaude(model, apiKey, testPrompt, timeout)
          break
        case 'ollama':
          response = await this.testOllama(model, apiKey, testPrompt, timeout)
          break
        case 'generic':
        default:
          response = await this.testGeneric(model, apiKey, testPrompt, timeout)
          break
      }

      // 添加日志记录最终响应
      WIKI.logger.info(`AI测试最终响应内容: ${response.response}`)

      return {
        success: true,
        message: '连接测试成功',
        modelInfo: response.modelInfo || `${provider} 模型连接正常`,
        provider: provider,
        response: response.response // 返回实际AI响应内容
      }
    } catch (err) {
      // 添加日志记录错误
      WIKI.logger.error(`AI连接测试失败: ${err.message}`)
      WIKI.logger.error(`错误堆栈: ${err.stack}`)
      
      let errorMessage = err.message
      if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
        errorMessage = `无法连接到服务器: ${model.base_url}`
      } else if (err.response?.status === 401) {
        errorMessage = 'API密钥无效或已过期'
      } else if (err.response?.status === 404) {
        errorMessage = '模型名称不存在或API路径错误'
      } else if (err.response?.status >= 500) {
        errorMessage = '服务器内部错误，请稍后重试'
      }
      
      return {
        success: false,
        message: `连接测试失败: ${errorMessage}`,
        error: errorMessage,
        response: null // 失败时响应为空
      }
    }
  }

  /**
   * 验证模型参数
   * @param {Object} model - 模型配置
   * @returns {Object} 验证结果
   */
  validateModelParameters(model) {
    // 检查必要字段
    if (!model.name || typeof model.name !== 'string' || model.name.trim() === '') {
      return { valid: false, error: '模型名称不能为空' }
    }
    
    if (!model.api_key_encrypted) {
      return { valid: false, error: 'API密钥不能为空' }
    }
    
    if (!model.base_url || typeof model.base_url !== 'string' || model.base_url.trim() === '') {
      return { valid: false, error: '基础URL不能为空' }
    }
    
    if (!model.model || typeof model.model !== 'string' || model.model.trim() === '') {
      return { valid: false, error: '模型名称不能为空' }
    }
    
    // 验证URL格式
    try {
      const url = new URL(model.base_url)
      if (!['http:', 'https:'].includes(url.protocol)) {
        return { valid: false, error: '基础URL必须使用HTTP或HTTPS协议' }
      }
    } catch (err) {
      return { valid: false, error: '基础URL格式无效' }
    }
    
    // 验证API密钥长度（基本检查）
    const decryptedKey = AIModel.decryptApiKey(model.api_key_encrypted)
    if (!decryptedKey || decryptedKey.length < 10) {
      return { valid: false, error: 'API密钥长度无效' }
    }
    
    return { valid: true, error: null }
  }

  /**
   * 预检查连接
   * @param {string} baseUrl - 基础URL
   * @param {number} timeout - 超时时间
   * @returns {Object} 预检查结果
   */
  async precheckConnection(baseUrl, timeout) {
    try {
      // 简单的HEAD请求检查服务器是否可访问
      await this.httpClient.head(baseUrl, { timeout: 5000 })
      return { success: true, error: null }
    } catch (err) {
      WIKI.logger.warn(`连接预检查失败: ${err.message}`)
      return {
        success: false,
        error: `无法连接到 ${baseUrl}，请检查URL是否正确和服务器是否运行`
      }
    }
  }

  /**
   * 检测AI提供商
   * @param {string} base_url - 基础URL
   * @returns {string} 提供商名称
   */
  detectProvider(baseUrl) {
    if (baseUrl.includes('api.openai.com')) {
      return 'openai'
    } else if (baseUrl.includes('anthropic.com') || baseUrl.includes('claude')) {
      return 'claude'
    } else if (baseUrl.includes('localhost') && baseUrl.includes('11434')) {
      return 'ollama'
    } else {
      return 'generic'
    }
  }

 /**
  * 获取或创建OpenAI客户端实例
  * @param {string} baseUrl - 基础URL
  * @param {string} apiKey - API密钥
  * @returns {OpenAI} OpenAI客户端实例
  */
 getOpenAIClient(baseUrl, apiKey) {
   const clientKey = `${baseUrl}_${apiKey}`
   if (!this.openaiClients.has(clientKey)) {
     this.openaiClients.set(clientKey, new OpenAI({
       apiKey: apiKey,
       baseURL: baseUrl
     }))
   }
   return this.openaiClients.get(clientKey)
 }

  /**
   * 测试OpenAI兼容的API
   */
  async testOpenAI(model, apiKey, prompt, timeout) {
    WIKI.logger.info('--- testOpenAI START ---')
    WIKI.logger.info(`model: ${JSON.stringify({
      name: model.name,
      base_url: model.base_url,
      model: model.model
    }, null, 2)}`)
    WIKI.logger.info(`apiKey: ${apiKey ? apiKey.substring(0, 10) + '...' : '未提供'}`)
    WIKI.logger.info(`prompt: ${prompt}`)
    WIKI.logger.info(`timeout: ${timeout}`)

    try {
      // 验证API密钥格式
      if (!apiKey.startsWith('sk-') && !apiKey.startsWith('sk-proj-') && !apiKey.startsWith('ak-')) {
        throw new Error('API密钥格式不正确，应该以sk-、sk-proj-或ak-开头')
      }

      const client = this.getOpenAIClient(model.base_url, apiKey)

      // 调试：打印请求参数
      const requestParams = {
        model: model.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 50,
        temperature: 0
      }
      WIKI.logger.info(`Request Params: ${JSON.stringify(requestParams, null, 2)}`)

      // 使用标准的OpenAI SDK调用
      const response = await client.chat.completions.create(requestParams)

      // 验证响应
      if (!response || !response.choices || !response.choices[0] || !response.choices[0].message) {
        throw new Error('API响应格式异常')
      }

      // 添加日志记录响应内容
      WIKI.logger.info(`OpenAI API Response: ${JSON.stringify({
        model: response.model,
        usage: response.usage,
        choiceCount: response.choices.length
      })}`)
      
      const content = response.choices[0].message.content
      WIKI.logger.info(`AI测试响应内容: ${content}`)

      return {
        modelInfo: response.model || model.model,
        usage: response.usage,
        response: content
      }
    } catch (err) {
      WIKI.logger.error(`OpenAI SDK调用失败: ${err.message}`)
      
      // 重新抛出更具体的错误信息
      if (err.status === 401) {
        throw new Error('API密钥无效或已过期，请检查您的API密钥')
      } else if (err.status === 404) {
        throw new Error(`模型 "${model.model}" 不存在，请检查模型名称是否正确`)
      } else if (err.status === 429) {
        throw new Error('API请求频率超限，请稍后重试')
      } else if (err.code === 'ENOTFOUND') {
        throw new Error(`无法连接到服务器 ${model.base_url}，请检查URL是否正确`)
      } else if (err.code === 'ECONNREFUSED') {
        throw new Error(`服务器拒绝连接 ${model.base_url}，请检查服务器是否运行`)
      } else {
        throw err
      }
    }
  }

  /**
    * 测试Claude API
    */
  async testClaude(model, apiKey, prompt, timeout) {
    const response = await this.httpClient.post(`${model.base_url}/v1/messages`, {
      model: model.model,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 50,
      temperature: 0
    }, {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json'
      },
      timeout: timeout
    })

    // 添加日志记录响应内容
    WIKI.logger.info(`Claude API Response: ${JSON.stringify(response.data)}`);
    WIKI.logger.info(`Claude测试响应内容: ${response.data.content[0].text}`)

    return {
      modelInfo: response.data.model || model.model,
      usage: response.data.usage,
      response: response.data.content[0].text // 返回实际响应内容
    }
  }

  /**
    * 测试Ollama API
    */
  async testOllama(model, apiKey, prompt, timeout) {
    const response = await this.httpClient.post(`${model.base_url}/api/chat`, {
      model: model.model,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      stream: false
    }, {
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey && { 'Authorization': `Bearer ${apiKey}` })
      },
      timeout: timeout
    })

    // 添加日志记录响应内容
    WIKI.logger.info(`Ollama API Response: ${JSON.stringify(response.data)}`);
    WIKI.logger.info(`Ollama测试响应内容: ${response.data.message.content}`)

    return {
      modelInfo: response.data.model || model.model,
      usage: { prompt_tokens: 0, completion_tokens: 0 },
      response: response.data.message.content // 返回实际响应内容
    }
  }

  /**
    * 测试通用API
    */
  async testGeneric(model, apiKey, prompt, timeout) {
    return this.testOpenAI(model, apiKey, prompt, timeout)
  }

  /**
   * 发送聊天消息到AI模型
   * @param {string} modelId - 模型ID
   * @param {Array} messages - 消息历史
   * @param {Object} options - 其他选项
   * @returns {Object} AI响应
   */
  async chat(modelId, messages, options = {}) {
    const model = await WIKI.models.AIModel.query().findById(modelId)
    if (!model) {
      throw new Error('AI模型不存在')
    }

    if (!model.isEnabled || !model.testPassed) {
      throw new Error('AI模型未启用或测试未通过')
    }

    const apiKey = model.decryptApiKey()
    if (!apiKey) {
      throw new Error('API密钥无效')
    }

    const provider = this.detectProvider(model.base_url)

    switch (provider) {
      case 'openai':
        return await this.callOpenAI(model, apiKey, messages, options)
      case 'claude':
        return await this.callClaude(model, apiKey, messages, options)
      case 'ollama':
        return await this.callOllama(model, apiKey, messages, options)
      case 'generic':
      default:
        return await this.callGeneric(model, apiKey, messages, options)
    }
  }

  /**
   * 调用OpenAI API
   */
  async callOpenAI(model, apiKey, messages, options) {
    const client = this.getOpenAIClient(model.base_url, apiKey)

    const response = await client.chat.completions.create({
      model: model.model,
      messages: messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 1000,
      stream: false
    })

    return {
      content: response.choices[0].message.content,
      model: response.model,
      usage: response.usage,
      provider: 'openai'
    }
  }

  /**
   * 调用Claude API
   */
  async callClaude(model, apiKey, messages, options) {
    const response = await this.httpClient.post(`${model.base_url}/v1/messages`, {
      model: model.model,
      messages: messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 1000
    }, {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json'
      }
    })

    return {
      content: response.data.content[0].text,
      model: response.data.model,
      usage: response.data.usage,
      provider: 'claude'
    }
  }

  /**
   * 调用Ollama API
   */
  async callOllama(model, apiKey, messages, options) {
    const response = await this.httpClient.post(`${model.base_url}/api/chat`, {
      model: model.model,
      messages: messages,
      stream: false,
      options: {
        temperature: options.temperature || 0.7,
        num_predict: options.maxTokens || 1000
      }
    }, {
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey && { 'Authorization': `Bearer ${apiKey}` })
      }
    })

    return {
      content: response.data.message.content,
      model: response.data.model,
      usage: { prompt_tokens: 0, completion_tokens: 0 },
      provider: 'ollama'
    }
  }

  /**
   * 调用通用API
   */
  async callGeneric(model, apiKey, messages, options) {
    // 默认使用OpenAI格式
    return await this.callOpenAI(model, apiKey, messages, options)
  }
}

module.exports = AIService
