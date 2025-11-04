const graphHelper = require('../../helpers/graph')
const _ = require('lodash')
const AIModel = require('../../models/aiModels')

/* global WIKI */

module.exports = {
  Query: {
    async ai() { return {} }
  },
  Mutation: {
    async ai() { return {} },
    async testConnection(parent, args, context, info) {
      WIKI.logger.info('--- testConnection resolver START ---');
      WIKI.logger.info('GraphQL resolver signature: parent, args, context, info');
      WIKI.logger.info(`args name: ${args.name}`);
      WIKI.logger.info(`args baseUrl: ${args.baseUrl}`);
      WIKI.logger.info(`args model: ${args.model}`);
      WIKI.logger.info(`args apiKey: ${args.apiKey}`);

       // 验证必要参数
       if (!args.name || !args.apiKey || !args.baseUrl || !args.model) {
         const missingParams = [];
         if (!args.name) missingParams.push('name');
         if (!args.apiKey) missingParams.push('apiKey');
         if (!args.baseUrl) missingParams.push('baseUrl');
         if (!args.model) missingParams.push('model');
         throw new Error(`缺少必要参数: ${missingParams.join(', ')}`);
       }

       try {
         // 创建临时模型实例进行测试，不保存到数据库
         const tempModelData = {
           name: args.name,
           api_key_encrypted: AIModel.encryptApiKey(args.apiKey),
           base_url: args.baseUrl,
           model: args.model
         }
         const tempModel = Object.assign(new AIModel(), tempModelData)

         WIKI.logger.info('临时AI模型实例创建完成:', {
           name: tempModel.name,
           baseUrl: tempModel.base_url,
           model: tempModel.model,
           apiKeyEncrypted: tempModel.api_key_encrypted ? '已加密' : '未加密'
         });

         // 调试：检查临时模型对象
         WIKI.logger.info('临时模型对象详情:', JSON.stringify(tempModel, null, 2));

        const aiService = new (require('../../modules/ai/aiService'))()
        WIKI.logger.info('AI服务实例创建完成');
        const testResult = await aiService.testConnection(tempModel)

         // 添加日志记录测试结果
         WIKI.logger.info('临时AI测试结果:', {
           success: testResult.success,
           message: testResult.message,
           response: testResult.response,
           modelInfo: testResult.modelInfo
         })

         return {
           success: testResult.success,
           message: testResult.message,
           modelInfo: testResult.modelInfo,
           response: testResult.response,
           responseResult: graphHelper.generateSuccess(testResult.message)
         }
       } catch (err) {
         WIKI.logger.error('testConnection resolver ERROR:', {
           message: err.message,
           stack: err.stack
         })
         return {
           success: false,
           message: err.message,
           responseResult: graphHelper.generateError(err)
         }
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

        const newModel = await AIModel.createModel(modelData)

        // 创建后自动测试连接
        const testResult = await newModel.testConnection()

        // 更新测试状态
        if (testResult.success) {
          await newModel.$query().patch({
            test_passed: true,
            updated_at: new Date().toISOString()
          })
          newModel.test_passed = true
        }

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

        // 更新后自动测试连接
        const testResult = await updatedModel.testConnection()

        // 更新测试状态
        if (testResult.success) {
          await updatedModel.$query().patch({
            test_passed: true,
            updated_at: new Date().toISOString()
          })
          updatedModel.test_passed = true
        }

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
