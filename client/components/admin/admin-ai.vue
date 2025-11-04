<template lang='pug'>
  v-container(fluid, grid-list-lg)
    v-layout(row, wrap)
      v-flex(xs12)
        .admin-header
          img.animated.fadeInUp(src='/assets/svg/icon-rest-api.svg', alt='AI', style='width: 80px;')
          .admin-header-title
            .headline.primary--text.animated.fadeInLeft AI配置管理
            .subtitle-1.grey--text.animated.fadeInLeft 管理AI模型配置和连接测试
          v-spacer
          v-btn.animated.fadeInDown(color='primary', depressed, large, @click='showCreateDialog = true')
            v-icon(left) mdi-plus
            span 新增模型
        v-card.mt-3.animated.fadeInUp
          v-simple-table(v-if='models && models.length > 0')
            template(v-slot:default)
              thead.grey(:class='$vuetify.theme.dark ? `darken-4-d5` : `lighten-5`')
                tr
                  th 模型名称
                  th API密钥预览
                  th 基础URL
                  th 模型名称
                  th 状态
                  th 测试状态
                  th 创建时间
                  th 操作
              tbody
                tr(v-for='model of models', :key='`model-` + model.id')
                  td
                    strong {{ model.name }}
                  td.caption {{ model.apiKeyPreview }}
                  td.caption {{ model.baseUrl }}
                  td.caption {{ model.model }}
                  td
                    v-chip(v-if='model.isEnabled', small, color='green', dark) 已启用
                    v-chip(v-else, small, color='grey', dark) 已禁用
                  td
                    v-chip(v-if='model.testPassed', small, color='green', dark) 测试通过
                    v-chip(v-else, small, color='red', dark) 测试失败
                  td {{ model.createdAt | moment('LL') }}
                  td
                    v-tooltip(bottom)
                      template(v-slot:activator='{ on }')
                        v-btn(icon, small, @click='editModel(model)', color='primary', v-on='on')
                          v-icon mdi-pencil
                      span 编辑模型
                    v-tooltip(bottom)
                      template(v-slot:activator='{ on }')
                        v-btn(icon, small, @click='toggleModel(model)', :color='model.isEnabled ? `red` : `green`', v-on='on')
                          v-icon(v-if='model.isEnabled') mdi-pause
                          v-icon(v-else) mdi-play
                      span(v-if='model.isEnabled') 禁用模型
                      span(v-else) 启用模型
                    v-tooltip(bottom)
                      template(v-slot:activator='{ on }')
                        v-btn(icon, small, @click='deleteModel(model)', color='red', v-on='on')
                          v-icon mdi-delete
                      span 删除模型
          v-card-text(v-else)
            v-alert.mb-0(icon='mdi-information', :value='true', outlined, color='info') 暂无AI模型配置，请点击上方按钮添加新模型

    // 新增/编辑模型对话框
    v-dialog(v-model='showCreateDialog', max-width='600', persistent)
      v-card
        v-card-title
          span.headline {{ editingModel ? '编辑模型' : '新增模型' }}
          v-spacer
          v-btn(icon, @click='closeDialog')
            v-icon mdi-close
        v-card-text
          v-form(ref='modelForm', v-model='formValid')
            v-text-field(
              v-model='formData.name'
              :rules='nameRules'
              label='模型名称'
              required
              outlined
              :counter='100'
            )
            v-text-field(
              v-model='formData.apiKey'
              :rules='apiKeyRules'
              label='API密钥'
              required
              outlined
              :type='showApiKey ? "text" : "password"'
              :counter='1000'
            )
              template(v-slot:append)
                v-icon(@click='showApiKey = !showApiKey')
                  | {{ showApiKey ? 'mdi-eye-off' : 'mdi-eye' }}
            v-text-field(
              v-model='formData.baseUrl'
              :rules='baseUrlRules'
              label='基础URL'
              required
              outlined
              :counter='255'
              placeholder='例如：https://api.openai.com/v1'
            )
            v-text-field(
              v-model='formData.model'
              :rules='modelRules'
              label='模型名称'
              required
              outlined
              :counter='100'
              placeholder='例如：gpt-4'
            )
        v-card-actions
          v-spacer
          v-btn(text, @click='closeDialog') 取消
          v-btn(color='orange', :disabled='!formValid || testLoading', @click='testConnection')
            v-icon(left) mdi-test-tube
            span 测试连接
          v-btn(color='primary', :disabled='!formValid', @click='saveModel') 保存

    // 测试结果对话框
    v-dialog(v-model='showTestDialog', max-width='600')
      v-card
        v-card-title 测试结果
        v-card-text
          v-alert(:type='testResult.success ? "success" : "error"', outlined)
            | {{ testResult.message }}
          v-card.mt-3(v-if='testResult.response')
            v-card-title.caption AI响应内容
            v-card-text
              pre {{ testResult.response }}
        v-card-actions
          v-spacer
          v-btn(text, @click='showTestDialog = false') 关闭

    // 删除确认对话框
    v-dialog(v-model='showDeleteDialog', max-width='500', persistent)
      v-card
        v-card-title.red--text 删除确认
        v-card-text
          | 确定要删除模型 "{{ currentModel && currentModel.name }}" 吗？此操作无法撤销。
        v-card-actions
          v-spacer
          v-btn(text, @click='showDeleteDialog = false') 取消
          v-btn(color='red', dark, @click='confirmDelete') 删除

</template>

<script>
import gql from 'graphql-tag'

export default {
  data() {
    return {
      models: [],
      showCreateDialog: false,
      showTestDialog: false,
      showDeleteDialog: false,
      editingModel: null,
      currentModel: null,
      formData: {
        name: '',
        apiKey: '',
        baseUrl: '',
        model: ''
      },
      formValid: false,
      testLoading: false,
      showApiKey: false,
      testResult: {
        success: false,
        message: '',
        response: ''
      },
      nameRules: [
        v => !!v || '模型名称不能为空',
        v => (v && v.length <= 100) || '模型名称不能超过100个字符'
      ],
      apiKeyRules: [
        v => !!v || 'API密钥不能为空',
        v => (v && v.length <= 1000) || 'API密钥不能超过1000个字符'
      ],
      baseUrlRules: [
        v => !!v || '基础URL不能为空',
        v => (v && v.length <= 255) || '基础URL不能超过255个字符',
        v => {
          try {
            new URL(v)
            return true
          } catch {
            return '请输入有效的URL格式'
          }
        }
      ],
      modelRules: [
        v => !!v || '模型名称不能为空',
        v => (v && v.length <= 100) || '模型名称不能超过100个字符'
      ]
    }
  },

  apollo: {
    model: {
      query: gql`
        query($id: ID!) {
          ai {
            model(id: $id) {
              id
              name
              apiKeyPreview
              apiKey
              baseUrl
              model
              isEnabled
              testPassed
              createdAt
            }
          }
        }
      `,
      variables() {
        return {
          id: this.editingModel?.id
        }
      },
      skip() {
        return !this.editingModel
      }
    }
  },

  methods: {
    decryptApiKey(apiKeyPreview) {
      // 简单的解密逻辑，实际应该从后端获取
      // 这里假设apiKeyPreview是加密的，需要解密
      // 但由于前端没有解密逻辑，暂时返回预览
      return apiKeyPreview
    },
    async loadModels() {
      try {
        const result = await this.$apollo.query({
          query: gql`
            query {
              ai {
                models {
                  id
                  name
                  apiKeyPreview
                  apiKey
                  baseUrl
                  model
                  isEnabled
                  testPassed
                  createdAt
                }
              }
            }
          `,
          fetchPolicy: 'network-only'
        })
        this.models = result.data.ai.models
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      }
    },

    editModel(model) {
      this.editingModel = model
      this.formData = {
        name: model.name,
        apiKey: model.apiKey, // 使用解密的API密钥
        baseUrl: model.baseUrl,
        model: model.model
      }
      this.showCreateDialog = true
    },

    async saveModel() {
      if (!this.$refs.modelForm.validate()) return

      try {
        if (this.editingModel) {
          // 更新模型
          await this.$apollo.mutate({
            mutation: gql`
              mutation($id: ID!, $name: String, $apiKey: String, $baseUrl: String, $model: String) {
                ai {
                  updateModel(id: $id, name: $name, apiKey: $apiKey, baseUrl: $baseUrl, model: $model) {
                    model {
                      id
                      name
                      apiKeyPreview
                      apiKey
                      baseUrl
                      model
                      isEnabled
                      testPassed
                      createdAt
                    }
                    responseResult {
                      succeeded
                      message
                    }
                  }
                }
              }
            `,
            variables: {
              id: this.editingModel.id,
              name: this.formData.name,
              apiKey: this.formData.apiKey,
              baseUrl: this.formData.baseUrl,
              model: this.formData.model
            }
          })
        } else {
          // 创建模型
          await this.$apollo.mutate({
            mutation: gql`
              mutation($name: String!, $apiKey: String!, $baseUrl: String!, $model: String!) {
                ai {
                  createModel(name: $name, apiKey: $apiKey, baseUrl: $baseUrl, model: $model) {
                    model {
                      id
                      name
                      apiKeyPreview
                      apiKey
                      baseUrl
                      model
                      isEnabled
                      testPassed
                      createdAt
                    }
                    responseResult {
                      succeeded
                      message
                    }
                  }
                }
              }
            `,
            variables: this.formData
          })
        }

        this.closeDialog()
        this.loadModels()

        this.$store.commit('showNotification', {
          style: 'success',
          message: this.editingModel ? '模型更新成功' : '模型创建成功',
          icon: 'check'
        })
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      }
    },

    async testConnection() {
      if (this.editingModel) {
        await this.testModel()
      } else {
        await this.testNewModel()
      }
    },

    async testNewModel() {
      this.testLoading = true
      try {
        const result = await this.$apollo.mutate({
          mutation: gql`
            mutation($name: String!, $apiKey: String!, $baseUrl: String!, $model: String!) {
              testConnection(name: $name, apiKey: $apiKey, baseUrl: $baseUrl, model: $model) {
                success
                message
                modelInfo
                response
                responseResult {
                  succeeded
                  message
                }
              }
            }
          `,
          variables: this.formData
        })

        this.testResult = {
          success: result.data.testConnection.success,
          message: result.data.testConnection.message,
          response: result.data.testConnection.response
        }
        this.showTestDialog = true
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      } finally {
        this.testLoading = false
      }
    },

    async testModel() {
      this.testLoading = true
      try {
        // 使用统一的后端测试连接API，传入现有模型的参数
        const result = await this.$apollo.mutate({
          mutation: gql`
            mutation($name: String!, $apiKey: String!, $baseUrl: String!, $model: String!) {
              testConnection(name: $name, apiKey: $apiKey, baseUrl: $baseUrl, model: $model) {
                success
                message
                response
                responseResult {
                  succeeded
                  message
                }
              }
            }
          `,
          variables: {
            name: this.editingModel.name,
            apiKey: this.editingModel.apiKey,
            baseUrl: this.editingModel.baseUrl,
            model: this.editingModel.model
          }
        })

        this.testResult = {
          success: result.data.testConnection.success,
          message: result.data.testConnection.message,
          response: result.data.testConnection.response
        }
        this.showTestDialog = true
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      } finally {
        this.testLoading = false
      }
    },

    async toggleModel(model) {
      try {
        if (model.isEnabled) {
          // 禁用模型
          await this.$apollo.mutate({
            mutation: gql`
              mutation($id: ID!) {
                ai {
                  disableModel(id: $id) {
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
            `,
            variables: {
              id: model.id
            }
          })
        } else {
          // 启用模型
          await this.$apollo.mutate({
            mutation: gql`
              mutation($id: ID!) {
                ai {
                  enableModel(id: $id) {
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
            `,
            variables: {
              id: model.id
            }
          })
        }

        this.loadModels()
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      }
    },

    deleteModel(model) {
      this.currentModel = model
      this.showDeleteDialog = true
    },

    async confirmDelete() {
      try {
        await this.$apollo.mutate({
          mutation: gql`
            mutation($id: ID!) {
              ai {
                deleteModel(id: $id) {
                  responseResult {
                    succeeded
                    message
                  }
                }
              }
            }
          `,
          variables: {
            id: this.currentModel.id
          }
        })

        this.showDeleteDialog = false
        this.loadModels()

        this.$store.commit('showNotification', {
          style: 'success',
          message: '模型删除成功',
          icon: 'check'
        })
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      }
    },

    closeDialog() {
      this.showCreateDialog = false
      this.editingModel = null
      this.formData = {
        name: '',
        apiKey: '',
        baseUrl: '',
        model: ''
      }
      this.$refs.modelForm?.resetValidation()
    }
  },

  mounted() {
    this.loadModels()
  },

  apollo: {
    // 可以在这里添加自动刷新查询
  }
}
</script>

<style lang='scss' scoped>
.admin-header {
  display: flex;
  justify-content: flex-start;
  align-items: center;

  &-title {
    margin-left: 1rem;
  }
}

.v-data-table {
  .v-chip {
    font-size: 0.75rem;
  }
}
</style>
