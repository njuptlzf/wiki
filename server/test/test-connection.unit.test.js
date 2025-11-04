const { expect } = require('chai');
const sinon = require('sinon');
const graphHelper = require('../helpers/graph');
const AIModel = require('../models/aiModels');

// Mock WIKI logger
global.WIKI = {
  logger: {
    info: sinon.stub(),
    error: sinon.stub()
  }
};

describe('AI Test Connection', () => {
  let aiResolver;
  let mockAIService;

  beforeEach(() => {
    // Reset all stubs
    sinon.reset();

    // Mock graphHelper
    sinon.stub(graphHelper, 'generateSuccess').returns({ succeeded: true, message: 'Success' });
    sinon.stub(graphHelper, 'generateError').returns({ succeeded: false, message: 'Error' });

    // Mock AIModel
    sinon.stub(AIModel, 'encryptApiKey').returns('encrypted-key');
    sinon.stub(AIModel, 'decryptApiKey').returns('decrypted-key');

    // Mock AI Service
    mockAIService = {
      testConnection: sinon.stub()
    };

    // Mock the require for aiService
    require.cache[require.resolve('../modules/ai/aiService')] = {
      exports: function() { return mockAIService; }
    };

    // Load the resolver
    aiResolver = require('../graph/resolvers/ai');
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('testConnection resolver', () => {
    it('should validate required parameters', async () => {
      const args = {
        name: '',
        apiKey: '',
        baseUrl: '',
        model: ''
      };

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(result.success).to.be.false;
      expect(result.message).to.include('缺少必要参数');
      expect(graphHelper.generateError.calledOnce).to.be.true;
    });

    it('should validate missing name parameter', async () => {
      const args = {
        apiKey: 'test-key',
        baseUrl: 'https://api.example.com',
        model: 'test-model'
      };

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(result.success).to.be.false;
      expect(result.message).to.include('缺少必要参数: name');
    });

    it('should validate missing apiKey parameter', async () => {
      const args = {
        name: 'test-model',
        baseUrl: 'https://api.example.com',
        model: 'test-model'
      };

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(result.success).to.be.false;
      expect(result.message).to.include('缺少必要参数: apiKey');
    });

    it('should validate missing baseUrl parameter', async () => {
      const args = {
        name: 'test-model',
        apiKey: 'test-key',
        model: 'test-model'
      };

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(result.success).to.be.false;
      expect(result.message).to.include('缺少必要参数: baseUrl');
    });

    it('should validate missing model parameter', async () => {
      const args = {
        name: 'test-model',
        apiKey: 'test-key',
        baseUrl: 'https://api.example.com'
      };

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(result.success).to.be.false;
      expect(result.message).to.include('缺少必要参数: model');
    });

    it('should successfully test connection with valid parameters', async () => {
      const args = {
        name: 'test-model',
        apiKey: 'test-key',
        baseUrl: 'https://api.example.com',
        model: 'gpt-4'
      };

      const mockTestResult = {
        success: true,
        message: '连接测试成功',
        response: '我是GPT模型，连接正常',
        modelInfo: 'GPT-4'
      };

      mockAIService.testConnection.resolves(mockTestResult);

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(AIModel.encryptApiKey.calledWith('test-key')).to.be.true;
      expect(mockAIService.testConnection.calledOnce).to.be.true;
      expect(result.success).to.be.true;
      expect(result.message).to.equal('连接测试成功');
      expect(result.response).to.equal('我是GPT模型，连接正常');
      expect(result.modelInfo).to.equal('GPT-4');
      expect(graphHelper.generateSuccess.calledWith('连接测试成功')).to.be.true;
    });

    it('should handle AI service errors gracefully', async () => {
      const args = {
        name: 'test-model',
        apiKey: 'test-key',
        baseUrl: 'https://api.example.com',
        model: 'gpt-4'
      };

      const error = new Error('连接超时');
      mockAIService.testConnection.rejects(error);

      const result = await aiResolver.Mutation.testConnection(null, args);

      expect(result.success).to.be.false;
      expect(result.message).to.equal('连接超时');
      expect(graphHelper.generateError.calledWith(error)).to.be.true;
    });

    it('should create temporary model instance correctly', async () => {
      const args = {
        name: 'Test Model',
        apiKey: 'test-key',
        baseUrl: 'https://api.example.com',
        model: 'gpt-4'
      };

      const mockTestResult = {
        success: true,
        message: '连接测试成功',
        response: '测试响应',
        modelInfo: 'GPT-4'
      };

      mockAIService.testConnection.resolves(mockTestResult);

      // Spy on AIModel constructor
      const modelConstructorSpy = sinon.spy();
      const originalAIModel = AIModel;
      const mockModelInstance = {
        name: null,
        api_key_encrypted: null,
        base_url: null,
        model: null
      };

      // Mock AIModel constructor
      const MockAIModel = function() {
        modelConstructorSpy();
        return mockModelInstance;
      };
      MockAIModel.encryptApiKey = originalAIModel.encryptApiKey;

      // Replace in the resolver
      const originalResolver = aiResolver.Mutation.testConnection;
      aiResolver.Mutation.testConnection = originalResolver.bind({
        ...aiResolver.Mutation,
        AIModel: MockAIModel
      });

      await aiResolver.Mutation.testConnection(null, args);

      expect(modelConstructorSpy.calledOnce).to.be.true;
      expect(mockModelInstance.name).to.equal('Test Model');
      expect(mockModelInstance.api_key_encrypted).to.equal('encrypted-key');
      expect(mockModelInstance.base_url).to.equal('https://api.example.com');
      expect(mockModelInstance.model).to.equal('gpt-4');
    });
  });
});