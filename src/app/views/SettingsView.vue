<script setup lang="ts">
import { useAppStore, type Theme } from '@/app/stores/app.store'
import { computed, ref, onMounted } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'

const appStore = useAppStore()

const themeOptions: { value: Theme; label: string; description: string }[] = [
  { value: 'system', label: '跟随系统', description: '根据系统主题自动切换' },
  { value: 'light', label: '浅色模式', description: '始终使用浅色主题' },
  { value: 'dark', label: '深色模式', description: '始终使用深色主题' },
]

const currentTheme = computed(() => appStore.theme)

const selectTheme = (theme: Theme) => {
  appStore.setTheme(theme)
}

const currentActualTheme = computed(() => {
  if (appStore.theme === 'system') {
    return `${appStore.systemTheme === 'dark' ? '深色' : '浅色'}模式`
  }
  return ''
})

// API Key 相关
const apiKey = ref('')
const apiKeySaved = ref(false)
const apiKeySaving = ref(false)
const showApiKey = ref(false)

// 加载 API Key
onMounted(async () => {
  try {
    const response = await window.electronAPI.settings.get('dashScopeApiKey')
    if (response.success && response.data) {
      apiKey.value = response.data
    }
  } catch (error) {
    console.error('Failed to load API key:', error)
  }
})

// 保存 API Key
const saveApiKey = async () => {
  apiKeySaving.value = true
  apiKeySaved.value = false

  try {
    await window.electronAPI.settings.set('dashScopeApiKey', apiKey.value)
    apiKeySaved.value = true

    // 3秒后隐藏成功提示
    setTimeout(() => {
      apiKeySaved.value = false
    }, 3000)
  } catch (error) {
    console.error('Failed to save API key:', error)
  } finally {
    apiKeySaving.value = false
  }
}

// 打开外部链接
const openExternalLink = async (url: string) => {
  try {
    await window.electronAPI.shell.openExternal(url)
  } catch (error) {
    console.error('Failed to open external link:', error)
  }
}

</script>

<template>
  <div class="p-8 bg-white dark:bg-neutral-950 min-h-full">
    <h1 class="text-xl font-semibold text-black dark:text-white mb-2">设置</h1>
    <p class="text-sm text-[#616161] dark:text-neutral-400 mb-8">
      个性化你的 Yogu Box 体验
    </p>

    <!-- 外观设置 -->
    <section class="mb-8">
      <h2 class="text-sm font-semibold text-black dark:text-white mb-3">
        外观
      </h2>

      <div class="flex gap-4">
        <div v-for="option in themeOptions" :key="option.value" @click="selectTheme(option.value)"
          class="group relative flex-1 flex flex-col gap-2 p-4 rounded-xl cursor-pointer transition-all border" :class="[
            currentTheme === option.value
              ? 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700'
              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700',
          ]">
          <!-- 内容 -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between mb-1">
              <h3 class="font-semibold text-sm" :class="[
                currentTheme === option.value
                  ? 'text-black dark:text-white'
                  : 'text-[#333333] dark:text-neutral-300',
              ]">
                {{ option.label }}
              </h3>
              <div v-if="currentTheme === option.value" class="w-2 h-2 rounded-full bg-green-500"></div>
            </div>
            <p class="text-xs" :class="[
              currentTheme === option.value
                ? 'text-[#616161] dark:text-neutral-400'
                : 'text-[#888888] dark:text-neutral-500',
            ]">
              {{ option.description }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- AI 设置 -->
    <section class="mb-8">
      <h2 class="text-sm font-semibold text-black dark:text-white mb-3">
        AI 配置
      </h2>

      <div class="space-y-4">
        <div>
          <label for="apiKey" class="block text-sm font-medium text-[#333333] dark:text-neutral-300 mb-2">
            DashScope API Key
          </label>
          <div class="flex gap-2">
            <div class="relative flex-1">
              <input id="apiKey" v-model="apiKey" :type="showApiKey ? 'text' : 'password'"
                placeholder="请输入你的 DashScope API Key"
                class="w-full px-3 py-2 pr-10 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-black dark:text-white placeholder-[#888888] dark:placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 transition-all"
                @keyup.enter="saveApiKey" />
              <button type="button" @click="showApiKey = !showApiKey"
                class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#888888] dark:text-neutral-500 hover:text-[#333333] dark:hover:text-neutral-300 transition-colors">
                <Eye v-if="!showApiKey" :size="16" />
                <EyeOff v-else :size="16" />
              </button>
            </div>
            <button @click="saveApiKey" :disabled="apiKeySaving"
              class="px-4 py-2 text-sm rounded-lg font-medium transition-all" :class="[
                apiKeySaved
                  ? 'bg-green-500 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed'
              ]">
              {{ apiKeySaving ? '保存中...' : apiKeySaved ? '已保存' : '保存' }}
            </button>
          </div>
          <p class="mt-2 text-xs text-[#888888] dark:text-neutral-500">
            用于图片描述生成和语义搜索功能。获取 API Key：
            <button @click="openExternalLink('https://dashscope.console.aliyun.com/apiKey')" type="button"
              class="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 underline cursor-pointer bg-transparent border-none p-0 font-inherit">
              DashScope 控制台
            </button>
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
