<script setup>
import { computed, onMounted, watch, ref, nextTick } from 'vue';
import { RouterView } from 'vue-router';
import TitleBar from '@/app/components/TitleBar.vue';
import Sidebar from '@/app/components/Sidebar.vue';
import ResizeDivider from '@/app/components/ResizeDivider.vue';
import { useAppStore } from '@/app/stores/app.store';
import { extractDominantColors } from '@/app/utils/colorExtractor';
import { Plus, X, FileText } from 'lucide-vue-next';

const appStore = useAppStore();
const isExtractingColors = ref(false);

const handleLeftSidebarResize = (delta) => {
  const newWidth = appStore.leftSidebarWidth + delta;
  appStore.setLeftSidebarWidth(newWidth);
};

const handleRightSidebarResize = (delta) => {
  const newWidth = appStore.rightSidebarWidth + delta;
  appStore.setRightSidebarWidth(newWidth);
};

// 初始化主题
onMounted(() => {
  appStore.initTheme();
});

// 计算当前主题类名
const themeClass = computed(() => {
  return appStore.currentTheme === 'dark' ? 'dark' : 'light';
});

// 监听选中图片变化，提取主色调
watch(() => appStore.selectedImage, async (newImage) => {
  if (newImage) {
    // 如果是文章类型或 URL 为空，不提取颜色
    if (newImage.assetType === 'article' || !newImage.url) {
      appStore.setDominantColors([]);
      return;
    }

    isExtractingColors.value = true;
    try {
      const colors = await extractDominantColors(newImage.url, 7);
      appStore.setDominantColors(colors);
    } catch (error) {
      console.error('提取主色调失败:', error);
      appStore.setDominantColors([]);
    } finally {
      isExtractingColors.value = false;
    }
  } else {
    appStore.setDominantColors([]);
  }
}, { immediate: true });

// --- 标签管理 ---
const availableTags = ref([]);
const imageTags = ref([]);
const newTagInput = ref('');
const showTagInput = ref(false);
const tagInputRef = ref(null);

// 加载所有标签
const loadAllTags = async () => {
  try {
    const res = await window.electronAPI.tag.getAll();
    if (res.success) {
      availableTags.value = res.data;
    }
  } catch (error) {
    console.error('Failed to load tags:', error);
  }
};

// 加载当前图片的标签
const loadImageTags = async (imageId) => {
  try {
    const res = await window.electronAPI.tag.getAssetTags(parseInt(imageId));
    if (res.success) {
      imageTags.value = res.data;
    }
  } catch (error) {
    console.error('Failed to load image tags:', error);
  }
};

// 监听选中图片变化，加载标签
watch(() => appStore.selectedImage, (newImage) => {
  if (newImage) {
    loadImageTags(newImage.id);
    loadAllTags();
  } else {
    imageTags.value = [];
  }
});

// 显示标签输入框
const showAddTagInput = () => {
  showTagInput.value = true;
  nextTick(() => {
    tagInputRef.value?.focus();
  });
};

// 添加标签
const handleAddTag = async () => {
  if (!newTagInput.value.trim() || !appStore.selectedImage) return;

  const tagName = newTagInput.value.trim();

  try {
    // 检查标签是否存在
    let tag = availableTags.value.find(t => t.name === tagName);

    if (!tag) {
      // 创建新标签
      const res = await window.electronAPI.tag.create(tagName);
      if (res.success) {
        tag = res.data;
        availableTags.value.push(tag);
      } else {
        console.error('Failed to create tag');
        return;
      }
    }

    // 添加到资源
    if (tag) {
      // 检查是否已添加
      if (imageTags.value.some(t => t.id === tag.id)) {
        newTagInput.value = '';
        showTagInput.value = false;
        return;
      }

      const res = await window.electronAPI.tag.addToAsset(parseInt(appStore.selectedImage.id), tag.id);
      if (res.success) {
        imageTags.value.push(tag);
        newTagInput.value = '';
        showTagInput.value = false;
      }
    }
  } catch (error) {
    console.error('Failed to add tag:', error);
  }
};

// 移除标签
const removeTag = async (tagId) => {
  if (!appStore.selectedImage) return;

  try {
    const res = await window.electronAPI.tag.removeFromAsset(parseInt(appStore.selectedImage.id), tagId);
    if (res.success) {
      imageTags.value = imageTags.value.filter(t => t.id !== tagId);
    }
  } catch (error) {
    console.error('Failed to remove tag:', error);
  }
};

console.log('This message is being logged by "App.vue", included via Vite');
</script>

<template>
  <div :class="themeClass" class="h-screen flex flex-col overflow-hidden bg-white dark:bg-neutral-950">
    <TitleBar />
    <div class="flex-1 flex overflow-hidden">
      <!-- 左侧边栏 -->
      <Sidebar v-if="appStore.showLeftSidebar" />

      <!-- 左侧边栏拖拽分隔条 -->
      <ResizeDivider v-if="appStore.showLeftSidebar" direction="left" @resize="handleLeftSidebarResize" />

      <!-- 主内容区 -->
      <main class="flex-1 overflow-auto">
        <RouterView />
      </main>

      <!-- 右侧边栏拖拽分隔条 -->
      <ResizeDivider v-if="appStore.showRightSidebar" direction="right" @resize="handleRightSidebarResize" />

      <!-- 右侧边栏 -->
      <div v-if="appStore.showRightSidebar" :style="{ width: `${appStore.rightSidebarWidth}px` }"
        class="bg-[#f3f3f3] dark:bg-neutral-900 border-l border-[#e5e5e5] dark:border-neutral-800 flex-shrink-0 flex flex-col overflow-hidden">
        <div v-if="appStore.selectedImage" class="flex-1 overflow-y-auto">
          <!-- 图片预览 -->
          <div class="p-4">
            <div class="overflow-hidden mb-4 flex items-center justify-center">
              <!-- 文章类型占位符 -->
              <div v-if="appStore.selectedImage.assetType === 'article'"
                class="w-full h-48 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg flex flex-col items-center justify-center text-blue-600 dark:text-blue-400">
                <FileText class="w-16 h-16 mb-2" />
                <span class="text-sm font-medium">文章</span>
              </div>

              <!-- 图片预览 -->
              <img v-else :src="appStore.selectedImage.url"
                :alt="appStore.selectedImage.title || `图片 ${appStore.selectedImage.id}`"
                class="rounded-lg max-w-full max-h-[400px] w-auto h-auto block object-contain" />
            </div>

            <!-- 主色调列表 -->
            <div v-if="appStore.dominantColors.length > 0 || isExtractingColors" class="mb-4">
              <h3 class="text-sm font-medium text-[#333333] dark:text-neutral-200 mb-2">主色调</h3>
              <div class="flex justify-center">
                <div
                  class="inline-flex items-center justify-center p-2 gap-1 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-[#e5e5e5] dark:border-neutral-700 overflow-hidden">
                  <template v-if="isExtractingColors">
                    <div class="flex-1 text-xs text-[#616161] dark:text-neutral-400 text-center">
                      正在提取颜色...
                    </div>
                  </template>
                  <template v-else>
                    <div v-for="(color, index) in appStore.dominantColors" :key="index"
                      class="w-4 h-4 rounded-full flex-shrink-0 border border-neutral-300/50 dark:border-neutral-600/50"
                      :style="{ backgroundColor: color }" :title="color"></div>
                  </template>
                </div>
              </div>
            </div>

            <!-- 标签 -->
            <div class="mb-4">
              <h3
                class="text-sm font-medium text-[#333333] dark:text-neutral-200 mb-2 flex items-center justify-between">
                <span>标签</span>
                <button @click="showAddTagInput"
                  class="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded transition-colors" title="添加标签">
                  <Plus class="w-4 h-4 text-[#616161] dark:text-neutral-400" />
                </button>
              </h3>

              <div class="flex flex-wrap gap-2">
                <div v-for="tag in imageTags" :key="tag.id"
                  class="inline-flex items-center px-2 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 border border-[#e5e5e5] dark:border-neutral-700 text-xs text-[#333333] dark:text-neutral-300 group">
                  {{ tag.name }}
                  <button @click="removeTag(tag.id)"
                    class="ml-1 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500">
                    <X class="w-3 h-3" />
                  </button>
                </div>

                <div v-if="showTagInput" class="w-full mt-1">
                  <input v-model="newTagInput" @keyup.enter="handleAddTag" @blur="showTagInput = false"
                    ref="tagInputRef" type="text" placeholder="输入标签名称..."
                    class="w-full px-2 py-1 text-sm rounded border border-[#e5e5e5] dark:border-neutral-700 bg-white dark:bg-neutral-800 focus:outline-none focus:border-blue-500 text-[#333333] dark:text-neutral-200" />
                </div>

                <div v-if="!showTagInput && imageTags.length === 0"
                  class="text-xs text-[#9e9e9e] dark:text-neutral-500 italic">
                  暂无标签
                </div>
              </div>
            </div>

            <!-- 图片信息 -->
            <div class="space-y-3">
              <div>
                <h3 class="text-sm font-medium text-[#333333] dark:text-neutral-200 mb-2">基本信息</h3>
                <div class="space-y-2 text-sm">
                  <div class="flex justify-between">
                    <span class="text-[#616161] dark:text-neutral-400">宽度</span>
                    <span class="text-[#333333] dark:text-neutral-200">{{ appStore.selectedImage.width }}px</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-[#616161] dark:text-neutral-400">高度</span>
                    <span class="text-[#333333] dark:text-neutral-200">{{ appStore.selectedImage.height }}px</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-[#616161] dark:text-neutral-400">宽高比</span>
                    <span class="text-[#333333] dark:text-neutral-200">
                      {{ (appStore.selectedImage.width / appStore.selectedImage.height).toFixed(2) }}
                    </span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-[#616161] dark:text-neutral-400">ID</span>
                    <span class="text-[#333333] dark:text-neutral-200 font-mono text-xs">{{ appStore.selectedImage.id
                      }}</span>
                  </div>
                </div>
              </div>

              <!-- URL 信息 -->
              <div>
                <h3 class="text-sm font-medium text-[#333333] dark:text-neutral-200 mb-2">URL</h3>
                <div
                  class="bg-white dark:bg-neutral-800 rounded-md p-2 border border-[#e5e5e5] dark:border-neutral-700">
                  <p class="text-xs text-[#616161] dark:text-neutral-400 break-all font-mono">
                    {{ appStore.selectedImage.url }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-else class="flex items-center justify-center h-full">
          <p class="text-[#616161] dark:text-neutral-400">请选择一张图片查看详情</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped></style>
