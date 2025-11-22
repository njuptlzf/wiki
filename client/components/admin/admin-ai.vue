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
                    persistent-hint
                    hint='启用AI相关功能，如文本生成、摘要等'
                  )

                  v-divider.mt-3
                  .body-2.grey--text.text--darken-1.mt-3 AI 功能状态
                  .caption.grey--text.pb-2 当前AI配置状态和可用功能

                  v-alert.mt-3(
                    :value='config.aiEnabled && config.aiProvider'
                    color='success'
                    icon='mdi-check-circle'
                    dark
                    ) AI功能已启用 - {{ aiProviders.find(p => p.value === config.aiProvider) && aiProviders.find(p => p.value === config.aiProvider).text }}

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
        aiEnabled: false
      },
      aiProviders: [
        { value: 'openai', text: 'OpenAI' },
        { value: 'anthropic', text: 'Anthropic Claude' },
        { value: 'google', text: 'Google Gemini' },
        { value: 'azure', text: 'Azure OpenAI' },
        { value: 'custom', text: '自定义' }
      ]
    }
  },
  methods: {
    async save() {
      try {
        const respRaw = await this.$apollo.mutate({
          mutation: gql`
            mutation (
              $aiProvider: String
              $aiApiKey: String
              $aiModel: String
              $aiEnabled: Boolean
            ) {
              site {
                updateConfig(
                  aiProvider: $aiProvider
                  aiApiKey: $aiApiKey
                  aiModel: $aiModel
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
        } else {
          throw new Error(resp.message)
        }
      } catch (err) {
        this.$store.commit('pushGraphError', err)
      }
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