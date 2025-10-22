// Jest setup file for server tests

// Mock WIKI global object
global.WIKI = {
  db: {
    knex: (table) => ({
      del: jest.fn().mockResolvedValue()
    })
  },
  graph: {
    execute: jest.fn().mockResolvedValue({
      data: {
        ai: {
          createModel: {
            responseResult: { succeeded: true, message: 'Success' },
            model: { id: 1, name: 'Test', isEnabled: false, testPassed: false }
          },
          models: [],
          updateModel: {
            responseResult: { succeeded: true, message: 'Success' },
            model: { id: 1, name: 'Updated Test' }
          },
          testModel: {
            success: false,
            message: 'Connection test failed'
          },
          disableModel: {
            responseResult: { succeeded: true, message: 'Success' },
            model: { id: 1, isEnabled: false }
          },
          enableModel: {
            responseResult: { succeeded: true, message: 'Success' },
            model: { id: 1, isEnabled: true }
          },
          deleteModel: {
            responseResult: { succeeded: true, message: 'AI模型删除成功' }
          }
        }
      }
    })
  }
}