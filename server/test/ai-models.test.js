const _ = require('lodash')

/* global WIKI */

describe('AI Models API', () => {
  let testModelId

  beforeEach(async () => {
    // 确保测试数据库连接
    await WIKI.db.knex('ai_models').del()
  })

  afterEach(async () => {
    // 清理测试数据
    await WIKI.db.knex('ai_models').del()
  })

  describe('Create Model', () => {
    it('should create a new AI model successfully', async () => {
      const testModel = {
        name: 'Test GPT-4',
        apiKey: 'test-api-key-12345',
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4'
      }

      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            createModel(
              name: "${testModel.name}"
              apiKey: "${testModel.apiKey}"
              baseUrl: "${testModel.baseUrl}"
              model: "${testModel.model}"
            ) {
              model {
                id
                name
                apiKeyPreview
                baseUrl
                model
                isEnabled
                testPassed
              }
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.createModel.responseResult.succeeded).toBe(true)
      expect(result.data.ai.createModel.model.name).toEqual(testModel.name)
      expect(result.data.ai.createModel.model.baseUrl).toEqual(testModel.baseUrl)
      expect(result.data.ai.createModel.model.model).toEqual(testModel.model)
      expect(result.data.ai.createModel.model.isEnabled).toBe(false)
      expect(result.data.ai.createModel.model.testPassed).toBe(false)

      testModelId = result.data.ai.createModel.model.id
    })

    it('should reject duplicate model names', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            createModel(
              name: "Test GPT-4"
              apiKey: "another-api-key"
              baseUrl: "https://api.anthropic.com"
              model: "claude-3"
            ) {
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.createModel.responseResult.succeeded).toBe(false)
      expect(result.data.ai.createModel.responseResult.message).toContain('模型名称已存在')
    })

    it('should validate required fields', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            createModel(
              name: ""
              apiKey: "test-key"
              baseUrl: "https://api.example.com"
              model: "test-model"
            ) {
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.createModel.responseResult.succeeded).toBe(false)
    })
  })

  describe('List Models', () => {
    it('should return list of models', async () => {
      const result = await WIKI.graph.execute(`
        query {
          ai {
            models {
              id
              name
              apiKeyPreview
              baseUrl
              model
              isEnabled
              testPassed
              createdAt
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(Array.isArray(result.data.ai.models)).toBe(true)
      expect(result.data.ai.models.length).toBeGreaterThanOrEqual(1)

      const testModel = _.find(result.data.ai.models, { name: 'Test GPT-4' })
      expect(testModel).toBeDefined()
      expect(testModel.apiKeyPreview).toEqual('test****2345')
    })
  })

  describe('Update Model', () => {
    it('should update model successfully', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            updateModel(
              id: "${testModelId}"
              name: "Updated Test GPT-4"
              model: "gpt-4-turbo"
            ) {
              model {
                id
                name
                model
              }
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.updateModel.responseResult.succeeded).toBe(true)
      expect(result.data.ai.updateModel.model.name).toEqual('Updated Test GPT-4')
      expect(result.data.ai.updateModel.model.model).toEqual('gpt-4-turbo')
    })
  })

  describe('Test Model', () => {
    it('should test model connection', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            testModel(id: "${testModelId}") {
              success
              message
              modelInfo
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      // 测试应该失败，因为我们使用的是假的API密钥
      expect(result.data.ai.testModel.success).toBe(false)
      expect(result.data.ai.testModel.message).toContain('连接测试失败')
    })
  })

  describe('Enable/Disable Model', () => {
    it('should disable model', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            disableModel(id: "${testModelId}") {
              model {
                id
                isEnabled
              }
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.disableModel.responseResult.succeeded).toBe(true)
      expect(result.data.ai.disableModel.model.isEnabled).toBe(false)
    })

    it('should enable model', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            enableModel(id: "${testModelId}") {
              model {
                id
                isEnabled
              }
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.enableModel.responseResult.succeeded).toBe(true)
      expect(result.data.ai.enableModel.model.isEnabled).toBe(true)
    })

    it('should reject enabling model that failed test', async () => {
      // 创建一个新的模型用于测试
      const testModel2 = {
        name: 'Test Model 2',
        apiKey: 'test-api-key-failed',
        baseUrl: 'https://api.example.com',
        model: 'test-model'
      }

      const createResult = await WIKI.graph.execute(`
        mutation {
          ai {
            createModel(
              name: "${testModel2.name}"
              apiKey: "${testModel2.apiKey}"
              baseUrl: "${testModel2.baseUrl}"
              model: "${testModel2.model}"
            ) {
              model {
                id
              }
              responseResult {
                succeeded
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      const model2Id = createResult.data.ai.createModel.model.id

      // 尝试启用未通过测试的模型
      const enableResult = await WIKI.graph.execute(`
        mutation {
          ai {
            enableModel(id: "${model2Id}") {
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(enableResult.data.ai.enableModel.responseResult.succeeded).toBe(false)
      expect(enableResult.data.ai.enableModel.responseResult.message).toContain('模型测试未通过')
    })
  })

  describe('Delete Model', () => {
    it('should delete model successfully', async () => {
      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            deleteModel(id: "${testModelId}") {
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(result.data.ai.deleteModel.responseResult.succeeded).toBe(true)
      expect(result.data.ai.deleteModel.responseResult.message).toEqual('AI模型删除成功')
    })

    it('should reject deleting enabled model', async () => {
      // 创建并启用一个模型
      const testModel = {
        name: 'Test Delete Enabled',
        apiKey: 'test-key-enabled',
        baseUrl: 'https://api.example.com',
        model: 'test-model'
      }

      const createResult = await WIKI.graph.execute(`
        mutation {
          ai {
            createModel(
              name: "${testModel.name}"
              apiKey: "${testModel.apiKey}"
              baseUrl: "${testModel.baseUrl}"
              model: "${testModel.model}"
            ) {
              model {
                id
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      const enabledModelId = createResult.data.ai.createModel.model.id

      // 尝试删除启用的模型
      const deleteResult = await WIKI.graph.execute(`
        mutation {
          ai {
            deleteModel(id: "${enabledModelId}") {
              responseResult {
                succeeded
                message
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      expect(deleteResult.data.ai.deleteModel.responseResult.succeeded).toBe(false)
      expect(deleteResult.data.ai.deleteModel.responseResult.message).toContain('无法删除启用的模型')
    })
  })

  describe('Security', () => {
    it('should mask API keys in responses', async () => {
      const testModel = {
        name: 'Security Test Model',
        apiKey: 'very-long-api-key-that-should-be-masked-123',
        baseUrl: 'https://api.example.com',
        model: 'test-model'
      }

      const result = await WIKI.graph.execute(`
        mutation {
          ai {
            createModel(
              name: "${testModel.name}"
              apiKey: "${testModel.apiKey}"
              baseUrl: "${testModel.baseUrl}"
              model: "${testModel.model}"
            ) {
              model {
                apiKeyPreview
              }
            }
          }
        }
      `, {
        context: {
          req: {
            user: { id: 1, permissions: ['manage:system'] }
          }
        }
      })

      const apiKeyPreview = result.data.ai.createModel.model.apiKeyPreview
      expect(apiKeyPreview).toEqual('very****123')
    })
  })
})
