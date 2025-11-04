/* global WIKI */

const axios = require('axios')
const https = require('https')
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
  }

  /**
   * 测试AI模型连接
   * @param {Object} model - AI模型配置
   * @returns {Object} 测试结果
   */
  async testConnection(model) {
    try {
      const apiKey = AIModel.decryptApiKey(model.api_key_encrypted)
      if (!apiKey) {
        return {
          success: false,
          message: 'API密钥无效或无法解密'
        }
      }

      const testPrompt = WIKI.config.ai?.test?.prompt || '你是哪家大模型，是否连接成功？'
      const timeout = WIKI.config.ai?.test?.timeout || 30000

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
        response: response.response  // 返回实际AI响应内容
      }
    } catch (err) {
      // 添加日志记录错误
      WIKI.logger.error(`AI连接测试失败: ${err.message}`)
      return {
        success: false,
        message: `连接测试失败: ${err.message}`,
        error: err.message,
        response: null  // 失败时响应为空
      }
    }
  }

  /**
   * 检测AI提供商
   * @param {string} base_url - 基础URL
   * @returns {string} 提供商名称
   */
  detectProvider(base_url) {
    if (base_url.includes('api.openai.com')) {
      return 'openai'
    } else if (base_url.includes('anthropic.com') || base_url.includes('claude')) {
      return 'claude'
    } else if (base_url.includes('localhost') && base_url.includes('11434')) {
      return 'ollama'
    } else {
      return 'generic'
    }
  }

  /**
    * 测试OpenAI兼容的API
    */
  async testOpenAI(model, apiKey, prompt, timeout) {
    WIKI.logger.info('--- testOpenAI START ---');
    WIKI.logger.info(`model: ${JSON.stringify({
      name: model.name,
      base_url: model.base_url,
      model: model.model
    }, null, 2)}`);
    WIKI.logger.info(`apiKey: ${apiKey ? apiKey.substring(0, 10) + '...' : '未提供'}`);
    WIKI.logger.info(`prompt: ${prompt}`);
    WIKI.logger.info(`timeout: ${timeout}`);

    // 调试：打印完整的请求URL和数据
    const requestUrl = `${model.base_url}/chat/completions`;
    const requestData = {
      model: model.model,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 50,
      temperature: 0
    };
    WIKI.logger.info(`Request URL: ${requestUrl}`);
    WIKI.logger.info(`Request Data: ${JSON.stringify(requestData, null, 2)}`);
    WIKI.logger.info(`Headers: ${JSON.stringify({
      'Authorization': `Bearer ${apiKey ? apiKey.substring(0, 10) + '...' : 'MISSING'}`,
      'Content-Type': 'application/json'
    })}`);

    const response = await this.httpClient.post(`${model.base_url}/chat/completions`, {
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

    // 添加日志记录响应内容
    WIKI.logger.info(`OpenAI API Response: ${JSON.stringify(response.data)}`);
    WIKI.logger.info(`AI测试响应内容: ${response.data.choices[0].message.content}`)

    return {
      modelInfo: response.data.model || model.model,
      usage: response.data.usage,
      response: response.data.choices[0].message.content  // 返回实际响应内容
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
      response: response.data.content[0].text  // 返回实际响应内容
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
      response: response.data.message.content  // 返回实际响应内容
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
    const response = await this.httpClient.post(`${model.base_url}/chat/completions`, {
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
