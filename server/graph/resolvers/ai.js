const graphHelper = require('../../helpers/graph')
const _ = require('lodash')

/* global WIKI */

module.exports = {
  Query: {
    async ai() { return {} }
  },
  Mutation: {
    async ai() { return {} }
  },
  AIQuery: {
    async models(obj, args, context, info) {
      try {
        const models = await WIKI.models.aiModels.getModels()
        return models.map(model => ({
          id: model.id,
          name: model.name,
          apiKeyPreview: WIKI.config.ai?.security?.maskApiKeys ? model.getApiKeyPreview() : AIModel.decryptApiKey(model.api_key_encrypted),
          baseUrl: model.base_url,
          model: model.model,
          isEnabled: model.is_enabled,
          testPassed: model.test_passed,
          createdAt: model.created_at,
          updatedAt: model.updated_at
        }))
      } catch (err) {
        WIKI.logger.error(err)
        return graphHelper.generateError(err)
      }
    },

    async model(obj, args, context, info) {
      try {
        const model = await WIKI.models.aiModels.query().findById(args.id)
        if (!model) {
          throw new WIKI.Error.InputInvalid('AI模型不存在')
        }

        return {
          id: model.id,
          name: model.name,
          apiKeyPreview: WIKI.config.ai?.security?.maskApiKeys ? model.getApiKeyPreview() : AIModel.decryptApiKey(model.api_key_encrypted),
          baseUrl: model.base_url,
          model: model.model,
          isEnabled: model.is_enabled,
          testPassed: model.test_passed,
          createdAt: model.created_at,
          updatedAt: model.updated_at
        }
      } catch (err) {
        WIKI.logger.error(err)
        return graphHelper.generateError(err)
      }
    }
  },

  AIMutation: {
    async createModel(obj, args, context) {
      try {
        const modelData = {
          name: args.name,
          apiKey: args.apiKey,
          baseUrl: args.baseUrl,
          model: args.model,
          isEnabled: false,
          testPassed: false
        }

        const newModel = await WIKI.models.aiModels.createModel(modelData)

        return {
          model: {
            id: newModel.id,
            name: newModel.name,
            apiKeyPreview: WIKI.config.ai?.security?.maskApiKeys ? newModel.getApiKeyPreview() : AIModel.decryptApiKey(newModel.api_key_encrypted),
            baseUrl: newModel.base_url,
            model: newModel.model,
            isEnabled: newModel.is_enabled,
            testPassed: newModel.test_passed,
            createdAt: newModel.created_at,
            updatedAt: newModel.updated_at
          },
          responseResult: graphHelper.generateSuccess('AI模型创建成功')
        }
      } catch (err) {
        WIKI.logger.error(err)
        return {
          model: null,
          responseResult: graphHelper.generateError(err)
        }
      }
    },

    async updateModel(obj, args, context) {
      try {
        const updateData = {}
        if (args.name !== undefined) updateData.name = args.name
        if (args.apiKey !== undefined) updateData.apiKey = args.apiKey
        if (args.baseUrl !== undefined) updateData.baseUrl = args.baseUrl
        if (args.model !== undefined) updateData.model = args.model

        const updatedModel = await WIKI.models.aiModels.updateModel(args.id, updateData)

        return {
          model: {
            id: updatedModel.id,
            name: updatedModel.name,
            apiKeyPreview: WIKI.config.ai?.security?.maskApiKeys ? updatedModel.getApiKeyPreview() : AIModel.decryptApiKey(updatedModel.api_key_encrypted),
            baseUrl: updatedModel.base_url,
            model: updatedModel.model,
            isEnabled: updatedModel.is_enabled,
            testPassed: updatedModel.test_passed,
            createdAt: updatedModel.created_at,
            updatedAt: updatedModel.updated_at
          },
          responseResult: graphHelper.generateSuccess('AI模型更新成功')
        }
      } catch (err) {
        WIKI.logger.error(err)
        return {
          model: null,
          responseResult: graphHelper.generateError(err)
        }
      }
    },

    async deleteModel(obj, args, context) {
      try {
        await WIKI.models.aiModels.deleteModel(args.id)
        return graphHelper.generateSuccess('AI模型删除成功')
      } catch (err) {
        WIKI.logger.error(err)
        return graphHelper.generateError(err)
      }
    },

    async testModel(obj, args, context) {
      try {
        const model = await WIKI.models.aiModels.query().findById(args.id)
        if (!model) {
          throw new WIKI.Error.InputInvalid('AI模型不存在')
        }

        const testResult = await model.testConnection()

        // 更新模型的测试状态
        await model.$query().patch({
          test_passed: testResult.success,
          updated_at: new Date().toISOString()
        })

        return {
          success: testResult.success,
          message: testResult.message,
          modelInfo: testResult.modelInfo,
          responseResult: graphHelper.generateSuccess(testResult.message)
        }
      } catch (err) {
        WIKI.logger.error(err)
        return {
          success: false,
          message: err.message,
          responseResult: graphHelper.generateError(err)
        }
      }
    },

    async enableModel(obj, args, context) {
      try {
        const updatedModel = await WIKI.models.aiModels.enableModel(args.id)

        return {
          model: {
            id: updatedModel.id,
            name: updatedModel.name,
            apiKeyPreview: WIKI.config.ai?.security?.maskApiKeys ? updatedModel.getApiKeyPreview() : AIModel.decryptApiKey(updatedModel.api_key_encrypted),
            baseUrl: updatedModel.base_url,
            model: updatedModel.model,
            isEnabled: updatedModel.is_enabled,
            testPassed: updatedModel.test_passed,
            createdAt: updatedModel.created_at,
            updatedAt: updatedModel.updated_at
          },
          responseResult: graphHelper.generateSuccess('AI模型启用成功')
        }
      } catch (err) {
        WIKI.logger.error(err)
        return {
          model: null,
          success: false,
          message: err.message,
          responseResult: graphHelper.generateError(err)
        }
      }
    },

    async disableModel(obj, args, context) {
      try {
        const updatedModel = await WIKI.models.aiModels.disableModel(args.id)

        return {
          model: {
            id: updatedModel.id,
            name: updatedModel.name,
            apiKeyPreview: WIKI.config.ai?.security?.maskApiKeys ? updatedModel.getApiKeyPreview() : AIModel.decryptApiKey(updatedModel.api_key_encrypted),
            baseUrl: updatedModel.base_url,
            model: updatedModel.model,
            isEnabled: updatedModel.is_enabled,
            testPassed: updatedModel.test_passed,
            createdAt: updatedModel.created_at,
            updatedAt: updatedModel.updated_at
          },
          responseResult: graphHelper.generateSuccess('AI模型禁用成功')
        }
      } catch (err) {
        WIKI.logger.error(err)
        return {
          model: null,
          responseResult: graphHelper.generateError(err)
        }
      }
    }
  }
}
