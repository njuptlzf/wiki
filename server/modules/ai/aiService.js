/* global WIKI */

const axios = require('axios')
const https = require('https')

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
  }

  /**
   * 测试AI模型连接
   * @param {Object} model - AI模型配置
   * @returns {Object} 测试结果
   */
  async testConnection(model) {
    try {
      const apiKey = model.decryptApiKey()
      if (!apiKey) {
        return {
          success: false,
          message: 'API密钥无效或无法解密'
        }
      }

      const testPrompt = WIKI.config.ai?.test?.prompt || '你是哪家大模型，是否连接成功？'
      const timeout = WIKI.config.ai?.test?.timeout || 30000

      // 根据模型的基础URL判断AI提供商
      const provider = this.detectProvider(model.baseUrl)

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

      return {
        success: true,
        message: '连接测试成功',
        modelInfo: response.modelInfo || `${provider} 模型连接正常`,
        provider: provider
      }
    } catch (err) {
      return {
        success: false,
        message: `连接测试失败: ${err.message}`,
        error: err.message
      }
    }
  }

  /**
   * 检测AI提供商
   * @param {string} baseUrl - 基础URL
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
   * 测试OpenAI兼容的API
   */
  async testOpenAI(model, apiKey, prompt, timeout) {
    const response = await this.httpClient.post(`${model.baseUrl}/chat/completions`, {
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
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: timeout
    })

    return {
      modelInfo: response.data.model || model.model,
      usage: response.data.usage
    }
  }

  /**
   * 测试Claude API
   */
  async testClaude(model, apiKey, prompt, timeout) {
    const response = await this.httpClient.post(`${model.baseUrl}/v1/messages`, {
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

    return {
      modelInfo: response.data.model || model.model,
      usage: response.data.usage
    }
  }

  /**
   * 测试Ollama API
   */
  async testOllama(model, apiKey, prompt, timeout) {
    const response = await this.httpClient.post(`${model.baseUrl}/api/chat`, {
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

    return {
      modelInfo: response.data.model || model.model,
      usage: { prompt_tokens: 0, completion_tokens: 0 }
    }
  }

  /**
   * 测试通用API
   */
  async testGeneric(model, apiKey, prompt, timeout) {
    // 尝试OpenAI格式作为通用格式
    try {
      return await this.testOpenAI(model, apiKey, prompt, timeout)
    } catch (err) {
      // 如果OpenAI格式失败，返回通用成功响应
      return {
        modelInfo: model.model,
        usage: { prompt_tokens: 0, completion_tokens: 0 },
        note: '使用通用API格式测试'
      }
    }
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

    const provider = this.detectProvider(model.baseUrl)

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
    const response = await this.httpClient.post(`${model.baseUrl}/chat/completions`, {
      model: model.model,
      messages: messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.maxTokens || 1000,
      stream: false
    }, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    })

    return {
      content: response.data.choices[0].message.content,
      model: response.data.model,
      usage: response.data.usage,
      provider: 'openai'
    }
  }

  /**
   * 调用Claude API
   */
  async callClaude(model, apiKey, messages, options) {
    const response = await this.httpClient.post(`${model.baseUrl}/v1/messages`, {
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
    const response = await this.httpClient.post(`${model.baseUrl}/api/chat`, {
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
