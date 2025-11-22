<template lang='pug'>
  v-container(fluid, grid-list-lg)
    v-layout(row wrap)
      v-flex(xs12)
        .admin-header
          img.animated.fadeInUp(src='/_assets/svg/icon-cube.svg', alt='AI', style='width: 80px;')
          .admin-header-title
            .headline.primary--text.animated.fadeInLeft AI 配置
            .subtitle-1.grey--text.animated.fadeInLeft.wait-p2s 配置AI功能设置
          v-spacer
          v-btn.animated.fadeInDown(color='success', depressed, @click='save', large)
            v-icon(left) mdi-check
            span 保存设置
        v-form.pt-3
          v-layout(row wrap)
            v-flex(lg6 xs12)
              v-card.animated.fadeInUp
                v-toolbar(color='primary', dark, dense, flat)
                  v-toolbar-title.subtitle-1 AI 提供商
                .px-3.pb-3
                  v-select(
                    outlined
                    :label='$t(`admin:ai.provider`)'
                    :items='aiProviders'
                    v-model='config.aiProvider'
                    prepend-icon='mdi-brain'
                    :hint='$t(`admin:ai.providerHint`)'
                    persistent-hint
                  )
                  v-text-field.mt-3(
                    outlined
                    :label='$t(`admin:ai.apiKey`)'
                    v-model='config.aiApiKey'
                    prepend-icon='mdi-key-variant'
                    :hint='$t(`admin:ai.apiKeyHint`)'
                    persistent-hint
                    type='password'
                  )
                  v-text-field.mt-3(
                    outlined
                    :label='$t(`admin:ai.model`)'
                    v-model='config.aiModel'
                    prepend-icon='mdi-cog-outline'
                    :hint='$t(`admin:ai.modelHint`)'
                    persistent-hint
                  )
                  v-text-field.mt-3(
                    outlined
                    :label='$t(`admin:ai.baseURL`)'
                    v-model='config.aiBaseURL'
                    prepend-icon='mdi-link'
                    :hint='$t(`admin:ai.baseURLHint`)'
                    persistent-hint
                    placeholder='https://api.openai.com/v1'
                  )

                  .mt-4
                    v-btn(
                      color='primary'
                      depressed
                      @click='testConnection'
                      :loading='testingConnection'
                      :disabled='!config.aiProvider || !config.aiApiKey || !config.aiModel'
                    )
                      v-icon(left) mdi-connection
                      span 测试连接

            v-flex(lg6 xs12)
              v-card.animated.fadeInUp.wait-p4s
                v-toolbar(color='indigo', dark, dense, flat)
                  v-toolbar-title.subtitle-1 AI 功能
                v-card-text
                  v-switch.mt-0(
                    inset
                    label='启用AI功能'
                    color='indigo'
                    v-model='config.aiEnabled'
                    :disabled='!connectionTestedComputed && !config.aiEnabled'
                    persistent-hint
                    :hint='config.aiEnabled ? "AI配置已启用，关闭将禁用AI功能" : (connectionTestedComputed ? "启用AI相关功能，如文本生成、摘要等" : "请先测试连接，确认配置有效后再启用AI功能")'
                  )

                  v-divider.mt-3
                  .body-2.grey--text.text--darken-1.mt-3 AI 功能状态
                  .caption.grey--text.pb-2 当前AI配置状态和可用功能

                  v-alert.mt-3(
                    :value='config.aiEnabled && config.aiProvider'
                    color='success'
                    icon='mdi-check-circle'
                    dark
                    ) AI功能已启用 - {{ getProviderText(config.aiProvider) }}

                  v-alert.mt-3(
                    :value='config.aiEnabled && !config.aiProvider'
                    color='warning'
                    icon='mdi-alert'
                    dark
                    ) 请配置AI提供商

                  v-alert.mt-3(
                    :value='!config.aiEnabled'
                    color='info'
                    icon='mdi-information'
                    dark
                    ) AI功能已禁用

                  v-divider.mt-3
                  .body-2.grey--text.text--darken-1.mt-3 测试结果
                  .caption.grey--text.pb-2 连接和模型测试的状态

                  v-alert.mt-3(
                    v-if='testResult'
                    :color='testResult.success ? "success" : "error"'
                    :icon='testResult.success ? "mdi-check-circle" : "mdi-alert-circle"'
                    dark
                    dismissible
                    @input='clearTestResult'
                  )
                    .font-weight-bold {{ testResult.success ? '测试成功' : '测试失败' }}
                    br
                    span {{ testResult.message }}
                    br
                    span.caption.grey--text(v-if='testResult.responseTime') 响应时间: {{ testResult.responseTime }}ms
                    br
                    div.mt-2(v-if='testResult.requestContent')
                      .font-weight-bold.grey--text.text--lighten-1 请求内容:
                      br
                      .text-body-2.mt-1 {{ testResult.requestContent }}
                    br
                    div.mt-2(v-if='testResult.responseContent')
                      .font-weight-bold.grey--text.text--lighten-1 模型响应:
                      br
                      .text-body-2.mt-1 {{ testResult.responseContent }}
                    br
                    span.caption.grey--text(v-if='testResult.modelInfo') {{ testResult.modelInfo }}

</template>

<script>
import _ from 'lodash'
import gql from 'graphql-tag'

export default {
  i18nOptions: { namespaces: 'admin' },
  data() {
    return {
      config: {
        aiProvider: '',
        aiApiKey: '',
        aiModel: '',
        aiBaseURL: '',
        aiEnabled: false
      },
      aiProviders: [
        { value: 'openai', text: 'OpenAI' },
        { value: 'anthropic', text: 'Anthropic Claude' },
        { value: 'google', text: 'Google Gemini' },
        { value: 'azure', text: 'Azure OpenAI' },
        { value: 'custom', text: '自定义' }
      ],
      testResult: null,
      testingConnection: false,
      connectionTested: false
    }
  },
  computed: {
    connectionTestedComputed: function() {
      return this.config.aiEnabled || this.connectionTested
    }
  },
  methods: {
    getProviderText(providerValue) {
      const provider = this.aiProviders.find(p => p.value === providerValue)
      return provider ? provider.text : '未知提供商'
    },
    async save() {
      try {
        const respRaw = await this.$apollo.mutate({
          mutation: gql`
            mutation (
              $aiProvider: String
              $aiApiKey: String
              $aiModel: String
              $aiBaseURL: String
              $aiEnabled: Boolean
            ) {
              site {
                updateConfig(
                  aiProvider: $aiProvider
                  aiApiKey: $aiApiKey
                  aiModel: $aiModel
                  aiBaseURL: $aiBaseURL
                  aiEnabled: $aiEnabled
                ) {
                  responseResult {
                    succeeded
                    errorCode
                    slug
                    message
                  }
                }
              }
            }
          `,
          variables: {
            aiProvider: _.get(this.config, 'aiProvider', ''),
            aiApiKey: _.get(this.config, 'aiApiKey', ''),
            aiModel: _.get(this.config, 'aiModel', ''),
            aiBaseURL: _.get(this.config, 'aiBaseURL', ''),
            aiEnabled: _.get(this.config, 'aiEnabled', false)
          },
          watchLoading (isLoading) {
            this.$store.commit(`loading${isLoading ? 'Start' : 'Stop'}`, 'admin-ai-update')
          }
        })
        const resp = _.get(respRaw, 'data.site.updateConfig.responseResult', {})
        if (resp.succeeded) {
          this.$store.commit('showNotification', {
            style: 'success',
            message: 'AI配置已保存',
            icon: 'check'
          })
          // 强制刷新配置，确保显示最新的配置
          this.$apollo.queries.config.refetch()
        } else {
          this.$store.commit('showNotification', {
            style: 'error',
            message: `保存失败: ${resp.message}`,
            icon: 'alert-circle'
          })
          throw new Error(resp.message)
        }
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      }
    },
    async testConnection() {
      try {
        this.testingConnection = true

        const respRaw = await this.$apollo.mutate({
          mutation: gql`
            mutation (
              $provider: String
              $apiKey: String
              $model: String
              $baseURL: String
            ) {
              site {
                testAiConnection(
                  provider: $provider
                  apiKey: $apiKey
                  model: $model
                  baseURL: $baseURL
                  testType: "full"
                ) {
                  responseResult {
                    succeeded
                    errorCode
                    message
                  }
                  testResult {
                    success
                    message
                    responseTime
                    requestContent
                    responseContent
                    modelInfo
                  }
                }
              }
            }
          `,
          variables: {
            provider: _.get(this.config, 'aiProvider', ''),
            apiKey: _.get(this.config, 'aiApiKey', ''),
            model: _.get(this.config, 'aiModel', ''),
            baseURL: _.get(this.config, 'aiBaseURL', ''),
            testType: 'full'
          },
          watchLoading: (isLoading) => {
            this.$store.commit(`loading${isLoading ? 'Start' : 'Stop'}`, 'admin-ai-test-connection')
          }
        })

        const resp = _.get(respRaw, 'data.site.testAiConnection', {})
        if (resp.responseResult && resp.responseResult.succeeded) {
          this.testResult = resp.testResult
          // 测试成功后自动启用AI功能
          if (this.testResult.success) {
            this.connectionTested = true
          }
        } else {
          this.testResult = {
            success: false,
            message: resp.responseResult ? resp.responseResult.message : '测试失败',
            responseTime: 0,
            modelResponse: ''
          }
          this.connectionTested = false
        }
      } catch (err) {
        this.testResult = {
          success: false,
          message: err.message || '连接测试失败',
          responseTime: 0,
          requestContent: '',
          responseContent: '',
          modelInfo: ''
        }
        this.connectionTested = false
        this.$store.commit('pushGraphError', err)
      } finally {
        this.testingConnection = false
      }
    },
    clearTestResult() {
      this.testResult = null
    }
  },
  apollo: {
    config: {
      query: gql`
        {
          site {
            config {
              aiProvider
              aiApiKey
              aiModel
              aiBaseURL
              aiEnabled
            }
          }
        }
      `,
      fetchPolicy: 'network-only',
      update: (data) => _.cloneDeep(data.site.config),
      watchLoading (isLoading) {
        this.$store.commit(`loading${isLoading ? 'Start' : 'Stop'}`, 'admin-ai-refresh')
      }
    }
  }
}
</script>

<style lang='scss'>
</style>