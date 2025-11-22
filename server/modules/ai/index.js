const OpenAI = require('openai')

/* global WIKI */

class AIService {
  constructor() {
    this.client = null
  }

  /**
   * 测试AI连接
   * @param {Object} config - AI配置
   * @param {string} config.provider - AI提供商
   * @param {string} config.apiKey - API密钥
   * @param {string} config.model - 模型名称
   * @param {string} config.baseURL - 自定义baseURL (可选)
   * @param {string} testType - 测试类型: 'basic', 'model' 或 'full'
   * @returns {Object} 测试结果
   */
  async testConnection(config, testType = 'full') {
    const startTime = Date.now()

    try {
      // 根据提供商设置默认baseURL
      let baseURL = config.baseURL
      if (!baseURL) {
        switch (config.provider) {
          case 'openai':
            baseURL = 'https://api.openai.com/v1'
            break
          case 'azure':
            // Azure OpenAI需要特殊的处理，但这里先用标准OpenAI API
            baseURL = 'https://api.openai.com/v1'
            break
          case 'anthropic':
            // Anthropic Claude - 注意：OpenAI SDK不直接支持，但很多兼容API支持
            baseURL = config.baseURL || 'https://api.anthropic.com/v1'
            break
          case 'google':
            // Google Gemini - 类似处理
            baseURL = config.baseURL || 'https://generativelanguage.googleapis.com/v1'
            break
          case 'custom':
            // 自定义需要提供baseURL
            if (!config.baseURL) {
              return {
                success: false,
                message: '自定义提供商需要指定baseURL',
                responseTime: Date.now() - startTime,
                requestContent: '',
                responseContent: '',
                modelInfo: ''
              }
            }
            break
          default:
            baseURL = 'https://api.openai.com/v1'
        }
      }

      // 初始化OpenAI客户端 (使用兼容模式)
      this.client = new OpenAI({
        apiKey: config.apiKey,
        baseURL: baseURL,
        timeout: 30000 // 30秒超时
      })

      if (testType === 'full') {
        // 完整测试：先测试连接，再测试模型
        try {
          // 1. 基本连接测试
          const models = await this.client.models.list()

          // 2. 模型调用测试
          const requestContent = '你是什么大模型？是否连接成功？请简短回答'
          const completion = await this.client.chat.completions.create({
            model: config.model,
            messages: [
              {
                role: 'user',
                content: requestContent
              }
            ],
            temperature: 0
          })

          const responseTime = Date.now() - startTime
          const responseContent = completion.choices[0]?.message?.content?.trim() || 'No response'

          return {
            success: true,
            message: '连接和模型测试均成功！',
            responseTime,
            requestContent,
            responseContent,
            modelInfo: `使用模型: ${config.model}，可用模型数量: ${models.data.length}`
          }
        } catch (modelError) {
          // 如果模型测试失败，但连接测试成功
          try {
            const models = await this.client.models.list()
            const responseTime = Date.now() - startTime
            return {
              success: false,
              message: `连接成功但模型测试失败: ${modelError.message}`,
              responseTime,
              requestContent: '你是什么大模型？是否连接成功？请简短回答',
              responseContent: '',
              modelInfo: `可用模型数量: ${models.data.length}，但模型调用失败`
            }
          } catch (connectError) {
            // 连接测试也失败
            const responseTime = Date.now() - startTime
            return {
              success: false,
              message: `连接测试失败: ${connectError.message}`,
              responseTime,
              requestContent: '',
              responseContent: '',
              modelInfo: ''
            }
          }
        }
      } else if (testType === 'basic') {
        // 基本连接测试：列出可用模型
        const models = await this.client.models.list()
        const responseTime = Date.now() - startTime

        return {
          success: true,
          message: `连接成功！API密钥有效。`,
          responseTime,
          requestContent: '',
          responseContent: '',
          modelInfo: `可用模型数量: ${models.data.length}`
        }
      } else if (testType === 'model') {
        // 模型调用测试：发送简单的提示词
        const requestContent = '你是什么大模型？是否连接成功？请简短回答'
        const completion = await this.client.chat.completions.create({
          model: config.model,
          messages: [
            {
              role: 'user',
              content: requestContent
            }
          ],
          temperature: 0
        })

        const responseTime = Date.now() - startTime
        const responseContent = completion.choices[0]?.message?.content?.trim() || 'No response'

        return {
          success: true,
          message: '模型调用成功！',
          responseTime,
          requestContent,
          responseContent,
          modelInfo: `使用模型: ${config.model}`
        }
      } else {
        return {
          success: false,
          message: '无效的测试类型',
          responseTime: Date.now() - startTime,
          requestContent: '',
          responseContent: '',
          modelInfo: ''
        }
      }
    } catch (error) {
      const responseTime = Date.now() - startTime

      let message = '连接失败'
      if (error.status === 401) {
        message = 'API密钥无效'
      } else if (error.status === 403) {
        message = 'API密钥权限不足'
      } else if (error.status === 429) {
        message = '请求频率过高，请稍后重试'
      } else if (error.code === 'ECONNREFUSED') {
        message = '无法连接到AI服务'
      } else if (error.code === 'ENOTFOUND') {
        message = '无法解析主机名，请检查baseURL'
      } else if (error.message) {
        message = `连接错误: ${error.message}`
      }

      return {
        success: false,
        message,
        responseTime,
        requestContent: '',
        responseContent: '',
        modelInfo: ''
      }
    }
  }
}

module.exports = AIService