/* global WIKI */

const { gql } = require('apollo-server-koa')

module.exports = gql`
  type AIModel {
    id: ID!
    name: String!
    apiKeyPreview: String!
    baseUrl: String!
    model: String!
    isEnabled: Boolean!
    testPassed: Boolean!
    createdAt: Date!
    updatedAt: Date!
  }

  type AIModelMutationResponse {
    model: AIModel
    responseResult: ResponseResult
  }

  type AITestConnectionResponse {
    success: Boolean!
    message: String!
    modelInfo: String
    provider: String
  }

  type AIChatResponse {
    content: String!
    model: String!
    usage: AIUsage
    provider: String!
  }

  type AIUsage {
    prompt_tokens: Int
    completion_tokens: Int
    total_tokens: Int
  }

  extend type Query {
    ai: AIDomain
  }

  extend type Mutation {
    ai: AIMutation
  }

  type AIDomain {
    models: [AIModel!]!
    enabledModel: AIModel
  }

  type AIMutation {
    createModel(name: String!, apiKey: String!, baseUrl: String!, model: String!): AIModelMutationResponse!
    updateModel(id: ID!, name: String, apiKey: String, baseUrl: String, model: String): AIModelMutationResponse!
    deleteModel(id: ID!): ResponseResult!
    testModel(id: ID!): AITestConnectionResponse!
    enableModel(id: ID!): AIModelMutationResponse!
    disableModel(id: ID!): AIModelMutationResponse!
    chat(modelId: ID!, messages: [AIMessageInput!]!, options: AIChatOptions): AIChatResponse!
  }

  input AIMessageInput {
    role: String!
    content: String!
  }

  input AIChatOptions {
    temperature: Float
    maxTokens: Int
  }
`
