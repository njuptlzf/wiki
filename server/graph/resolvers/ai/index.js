/* global WIKI */

const { AuthenticationError, ForbiddenError } = require('apollo-server')
const Model = require('../../../models/aiModels')
const AIService = require('../../../modules/ai/aiService')

module.exports = {
  Query: {
    ai: () => ({})
  },

  Mutation: {
    ai: () => ({})
  },

  AIDomain: {
    async models(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能访问AI模型')
      }

      try {
        const models = await Model.getModels()
        return models.map(model => ({
          ...model,
          apiKeyPreview: model.getApiKeyPreview()
        }))
      } catch (err) {
        WIKI.logger.error('获取AI模型列表失败:', err)
        throw new Error('获取AI模型列表失败')
      }
    },

    async enabledModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能访问AI模型')
      }

      try {
        const model = await Model.getEnabledModel()
        if (model) {
          return {
            ...model,
            apiKeyPreview: model.getApiKeyPreview()
          }
        }
        return null
      } catch (err) {
        WIKI.logger.error('获取启用的AI模型失败:', err)
        throw new Error('获取启用的AI模型失败')
      }
    }
  },

  AIMutation: {
    async createModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能创建AI模型')
      }

      try {
        const modelData = {
          name: args.name,
          apiKey: args.apiKey,
          baseUrl: args.baseUrl,
          model: args.model,
          isEnabled: false,
          testPassed: false
        }

        const model = await Model.createModel(modelData)

        return {
          model: {
            ...model,
            apiKeyPreview: model.getApiKeyPreview()
          },
          responseResult: {
            succeeded: true,
            message: 'AI模型创建成功'
          }
        }
      } catch (err) {
        WIKI.logger.error('创建AI模型失败:', err)
        throw new Error(err.message || '创建AI模型失败')
      }
    },

    async updateModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能更新AI模型')
      }

      try {
        const updateData = {}
        if (args.name !== undefined) updateData.name = args.name
        if (args.apiKey !== undefined) updateData.apiKey = args.apiKey
        if (args.baseUrl !== undefined) updateData.baseUrl = args.baseUrl
        if (args.model !== undefined) updateData.model = args.model

        const model = await Model.updateModel(args.id, updateData)

        return {
          model: {
            ...model,
            apiKeyPreview: model.getApiKeyPreview()
          },
          responseResult: {
            succeeded: true,
            message: 'AI模型更新成功'
          }
        }
      } catch (err) {
        WIKI.logger.error('更新AI模型失败:', err)
        throw new Error(err.message || '更新AI模型失败')
      }
    },

    async deleteModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能删除AI模型')
      }

      try {
        await Model.deleteModel(args.id)

        return {
          succeeded: true,
          message: 'AI模型删除成功'
        }
      } catch (err) {
        WIKI.logger.error('删除AI模型失败:', err)
        throw new Error(err.message || '删除AI模型失败')
      }
    },

    async testModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能测试AI模型')
      }

      try {
        const modelData = await Model.query().findById(args.id)
        if (!modelData) {
          throw new Error('AI模型不存在')
        }
        const model = Model.fromJson(modelData)

        const aiService = new AIService()
        const result = await aiService.testConnection(model)

        // 添加日志记录测试结果
        WIKI.logger.info('AI测试结果 (index):', { success: result.success, message: result.message, response: result.response })

        // 如果测试成功，更新模型状态
        if (result.success) {
          await model.$query().patch({ testPassed: true })
        } else {
          await model.$query().patch({ testPassed: false })
        }

        return result
      } catch (err) {
        WIKI.logger.error('测试AI模型连接失败:', err)
        return {
          success: false,
          message: err.message || '测试AI模型连接失败',
          error: err.message
        }
      }
    },

    async enableModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能启用AI模型')
      }

      try {
        const model = await Model.enableModel(args.id)

        return {
          model: {
            ...model,
            apiKeyPreview: model.getApiKeyPreview()
          },
          responseResult: {
            succeeded: true,
            message: 'AI模型启用成功'
          }
        }
      } catch (err) {
        WIKI.logger.error('启用AI模型失败:', err)
        throw new Error(err.message || '启用AI模型失败')
      }
    },

    async disableModel(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能禁用AI模型')
      }

      try {
        const model = await Model.disableModel(args.id)

        return {
          model: {
            ...model,
            apiKeyPreview: model.getApiKeyPreview()
          },
          responseResult: {
            succeeded: true,
            message: 'AI模型禁用成功'
          }
        }
      } catch (err) {
        WIKI.logger.error('禁用AI模型失败:', err)
        throw new Error(err.message || '禁用AI模型失败')
      }
    },

    async chat(obj, args, context) {
      if (!context.user || !context.user.id) {
        throw new AuthenticationError('必须登录才能使用AI对话功能')
      }

      try {
        const aiService = new AIService()
        const result = await aiService.chat(args.modelId, args.messages, args.options || {})

        return result
      } catch (err) {
        WIKI.logger.error('AI对话失败:', err)
        throw new Error(err.message || 'AI对话失败')
      }
    }
  }
}
