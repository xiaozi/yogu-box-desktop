<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ArrowLeft, ArrowRight, Search, PanelLeft, PanelRight, Settings, Plus, File, Link, FileText, X } from 'lucide-vue-next';
import { computed, ref, nextTick, onMounted, onUnmounted } from 'vue';
import { useAppStore } from '@/app/stores/app.store';

const router = useRouter();
const appStore = useAppStore();

// 检测平台
const isWindows = ref(false);

// 检查是否可以后退
const canGoBack = computed(() => {
  return window.history.length > 1;
});

// 检查是否可以前进
const canGoForward = computed(() => {
  return window.history.length > 1;
});

const goBack = () => {
  router.back();
};

const goForward = () => {
  router.forward();
};

const goToSettings = () => {
  router.push('/settings');
};

// 搜索相关状态
const isSearchActive = ref(false);
const searchInputRef = ref<HTMLInputElement | null>(null);
const searchText = ref('');

const startSearch = async () => {
  isSearchActive.value = true;
  await nextTick();
  searchInputRef.value?.focus();
};

const endSearch = (force = false) => {
  if (!searchText.value?.trim() || force) {
    isSearchActive.value = false;
    if (force) {
      searchText.value = '';
      appStore.setSearchQuery('');
      appStore.triggerRefresh();
    }
  }
};

const handleSearch = () => {
  appStore.setSearchQuery(searchText.value);
  appStore.triggerRefresh();
};

const clearSearch = () => {
  searchText.value = '';
  searchInputRef.value?.focus();
  appStore.setSearchQuery('');
  appStore.triggerRefresh();
};

// 添加菜单相关状态
const isAddMenuOpen = ref(false);
const addMenuRef = ref<HTMLElement | null>(null);
const addButtonRef = ref<HTMLElement | null>(null);

const toggleAddMenu = () => {
  isAddMenuOpen.value = !isAddMenuOpen.value;
};

const closeAddMenu = () => {
  isAddMenuOpen.value = false;
};

// 处理点击外部关闭菜单
const handleClickOutside = (event: MouseEvent) => {
  if (
    isAddMenuOpen.value &&
    addMenuRef.value &&
    addButtonRef.value &&
    !addMenuRef.value.contains(event.target as Node) &&
    !addButtonRef.value.contains(event.target as Node)
  ) {
    closeAddMenu();
  }
};

// 窗口焦点状态
const isWindowFocused = ref(true);

const handleWindowFocus = () => {
  isWindowFocused.value = true;
};

const handleWindowBlur = () => {
  isWindowFocused.value = false;
};

// 添加选项处理函数
const handleAddLocalFile = async () => {
  closeAddMenu();

  try {
    // 调用文件选择对话框
    const response = await window.electronAPI.file.select();

    if (!response.success) {
      console.error('选择文件失败:', response.error);
      return;
    }

    const filePaths = response.data;

    // 如果没有选择文件，直接返回
    if (!filePaths || filePaths.length === 0) {
      return;
    }

    console.log('选择的文件:', filePaths);

    // 导入文件
    const importResponse = await window.electronAPI.file.import(filePaths);

    if (!importResponse.success) {
      console.error('导入文件失败:', importResponse.error);
      return;
    }

    const result = importResponse.data;
    console.log(`导入完成: 成功 ${result.success} 个，失败 ${result.failed} 个`);

    if (result.errors && result.errors.length > 0) {
      console.error('导入错误:', result.errors);
    }

    // 触发图片列表刷新
    if (result.success > 0) {
      appStore.triggerRefresh();
    }
  } catch (error) {
    console.error('添加文件时发生错误:', error);
  }
};

const handleAddUrl = () => {
  closeAddMenu();
  isUrlDialogOpen.value = true;
};

const handleAddArticle = () => {
  closeAddMenu();
  router.push('/article');
};

// URL 对话框相关状态
const isUrlDialogOpen = ref(false);
const urlInput = ref('');
const isDownloading = ref(false);
const downloadError = ref('');

const closeUrlDialog = () => {
  isUrlDialogOpen.value = false;
  urlInput.value = '';
  downloadError.value = '';
};

const handleUrlSubmit = async () => {
  if (!urlInput.value.trim()) {
    downloadError.value = '请输入有效的 URL';
    return;
  }

  // 验证 URL 格式
  try {
    new URL(urlInput.value.trim());
  } catch (error) {
    downloadError.value = '请输入有效的 URL 格式';
    return;
  }

  isDownloading.value = true;
  downloadError.value = '';

  try {
    const response = await window.electronAPI.asset.downloadFromUrl(urlInput.value.trim());

    if (!response.success) {
      downloadError.value = response.error || '下载失败';
      isDownloading.value = false;
      return;
    }

    const result = response.data;
    console.log(`下载完成: 成功 ${result.success} 个，失败 ${result.failed} 个`);

    if (result.errors && result.errors.length > 0) {
      console.error('下载错误:', result.errors);
      downloadError.value = result.errors[0].error;
      isDownloading.value = false;
      return;
    }

    // 触发图片列表刷新
    if (result.success > 0) {
      appStore.triggerRefresh();
      closeUrlDialog();
    }
  } catch (error) {
    console.error('下载文件时发生错误:', error);
    downloadError.value = '下载文件时发生错误';
  } finally {
    isDownloading.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  window.addEventListener('focus', handleWindowFocus);
  window.addEventListener('blur', handleWindowBlur);
  
  // 检测平台
  if (navigator.platform.toLowerCase().includes('win')) {
    isWindows.value = true;
  }
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('focus', handleWindowFocus);
  window.removeEventListener('blur', handleWindowBlur);
});
</script>

<template>
  <div
    class="h-10 flex items-center justify-between px-3 select-none border-b border-[#e5e5e5] dark:border-neutral-800 transition-colors duration-200"
    :class="isWindowFocused ? 'bg-[#ebebeb] dark:bg-neutral-900' : 'bg-[#f3f3f3] dark:bg-neutral-800'"
    style="-webkit-app-region: drag">
    <!-- 左侧占位 -->
    <div class="w-20"></div>

    <!-- 中间：导航和搜索栏 -->
    <div class="flex items-center gap-3" style="-webkit-app-region: no-drag">
      <!-- 导航按钮组 -->
      <div class="flex items-center gap-1">
        <!-- 后退按钮 -->
        <button @click="goBack" :disabled="!canGoBack" class="w-7 h-7 flex items-center justify-center rounded" :class="canGoBack
          ? 'text-[#424242] hover:text-black hover:bg-[#e8e8e8] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer'
          : 'text-[#c5c5c5] dark:text-neutral-600 cursor-not-allowed'" title="后退">
          <ArrowLeft :size="18" />
        </button>

        <!-- 前进按钮 -->
        <button @click="goForward" :disabled="!canGoForward" class="w-7 h-7 flex items-center justify-center rounded"
          :class="canGoForward
            ? 'text-[#424242] hover:text-black hover:bg-[#e8e8e8] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer'
            : 'text-[#c5c5c5] dark:text-neutral-600 cursor-not-allowed'" title="前进">
          <ArrowRight :size="18" />
        </button>
      </div>

      <!-- 搜索框 -->
      <div class="w-80 h-7">
        <button v-if="!isSearchActive" @click="startSearch"
          class="w-full h-full px-3 rounded-md bg-white dark:bg-neutral-800 text-black dark:text-white text-sm flex items-center justify-center gap-2 hover:bg-[#f8f8f8] dark:hover:bg-neutral-700 cursor-pointer border border-[#e5e5e5] dark:border-transparent transition-colors">
          <Search :size="16" class="text-[#6c6c6c] dark:text-neutral-500" />
          <span class="text-[#6c6c6c] dark:text-neutral-500">搜索...</span>
        </button>
        <div v-else class="w-full h-full relative">
          <Search :size="14" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6c6c6c] dark:text-neutral-500" />
          <input ref="searchInputRef" v-model="searchText" @blur="endSearch(false)" @keydown.esc="endSearch(true)"
            @keydown.enter="handleSearch" type="text"
            class="w-full h-full pl-8 pr-8 rounded-md bg-white dark:bg-neutral-800 text-black dark:text-white text-sm border border-[#e5e5e5] dark:border-transparent focus:outline-none focus:border-blue-500 placeholder-[#6c6c6c] dark:placeholder-neutral-500"
            placeholder="搜索..." />
          <button v-if="searchText" @mousedown.prevent="clearSearch"
            class="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-[#e8e8e8] dark:hover:bg-neutral-700 text-[#6c6c6c] dark:text-neutral-500 transition-colors">
            <X :size="14" />
          </button>
        </div>
      </div>

      <!-- 添加按钮和菜单 -->
      <div class="relative">
        <button ref="addButtonRef" @click="toggleAddMenu"
          class="w-7 h-7 flex items-center justify-center rounded text-[#424242] hover:text-black hover:bg-[#e8e8e8] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer"
          :class="{ 'bg-[#e8e8e8] dark:bg-neutral-800': isAddMenuOpen }" title="添加">
          <Plus :size="18" />
        </button>

        <!-- 下拉菜单 -->
        <Transition enter-active-class="transition ease-out duration-100"
          enter-from-class="transform opacity-0 scale-95" enter-to-class="transform opacity-100 scale-100"
          leave-active-class="transition ease-in duration-75" leave-from-class="transform opacity-100 scale-100"
          leave-to-class="transform opacity-0 scale-95">
          <div v-if="isAddMenuOpen" ref="addMenuRef"
            class="absolute top-full mt-1 right-0 w-48 bg-white dark:bg-neutral-800 rounded-lg border border-[#e5e5e5] dark:border-neutral-700 py-1 z-50">
            <!-- 添加文件 -->
            <button @click="handleAddLocalFile"
              class="w-full px-3 py-2 flex items-center gap-3 text-sm text-[#424242] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors">
              <File :size="16" class="text-[#6c6c6c] dark:text-neutral-400" />
              <span>添加文件</span>
            </button>

            <!-- 添加网址 -->
            <button @click="handleAddUrl"
              class="w-full px-3 py-2 flex items-center gap-3 text-sm text-[#424242] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors">
              <Link :size="16" class="text-[#6c6c6c] dark:text-neutral-400" />
              <span>添加网址</span>
            </button>

            <!-- 添加文章 -->
            <button @click="handleAddArticle"
              class="w-full px-3 py-2 flex items-center gap-3 text-sm text-[#424242] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors">
              <FileText :size="16" class="text-[#6c6c6c] dark:text-neutral-400" />
              <span>添加文章</span>
            </button>
          </div>
        </Transition>
      </div>
    </div>

    <!-- 右侧：侧边栏切换按钮和设置 -->
    <div class="flex items-center gap-1" style="-webkit-app-region: no-drag">
      <!-- 切换左侧边栏按钮 -->
      <button @click="appStore.toggleLeftSidebar()"
        class="w-7 h-7 flex items-center justify-center rounded text-[#424242] hover:text-black hover:bg-[#e8e8e8] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer"
        title="切换左侧边栏">
        <PanelLeft :size="18" />
      </button>

      <!-- 切换右侧边栏按钮 -->
      <button @click="appStore.toggleRightSidebar()"
        class="w-7 h-7 flex items-center justify-center rounded text-[#424242] hover:text-black hover:bg-[#e8e8e8] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer"
        title="切换右侧边栏">
        <PanelRight :size="18" />
      </button>

      <!-- 设置按钮 -->
      <button @click="goToSettings"
        class="w-7 h-7 flex items-center justify-center rounded text-[#424242] hover:text-black hover:bg-[#e8e8e8] dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer"
        title="设置">
        <Settings :size="18" />
      </button>
      
      <!-- Windows 平台右侧占位，为系统窗口控制按钮留出空间 -->
      <div v-if="isWindows" class="w-[138px]"></div>
    </div>
  </div>

  <!-- URL 输入对话框 -->
  <Transition enter-active-class="transition ease-out duration-200" enter-from-class="transform opacity-0"
    enter-to-class="transform opacity-100" leave-active-class="transition ease-in duration-150"
    leave-from-class="transform opacity-100" leave-to-class="transform opacity-0">
    <div v-if="isUrlDialogOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      @click.self="closeUrlDialog">
      <div class="bg-white dark:bg-neutral-800 rounded-lg w-[500px] max-w-[90vw] p-6">
        <h2 class="text-lg font-semibold text-black dark:text-white mb-4">添加网址</h2>

        <div class="mb-4">
          <input v-model="urlInput" @keydown.enter="handleUrlSubmit" @keydown.esc="closeUrlDialog" type="text"
            placeholder="请输入图片或视频的 URL"
            class="w-full px-3 py-2 rounded-md bg-white dark:bg-neutral-700 text-black dark:text-white border border-[#e5e5e5] dark:border-neutral-600 focus:outline-none focus:border-blue-500 placeholder-[#6c6c6c] dark:placeholder-neutral-400"
            :disabled="isDownloading" />

          <p v-if="downloadError" class="mt-2 text-sm text-red-500">{{ downloadError }}</p>
        </div>

        <div class="flex justify-end gap-2">
          <button @click="closeUrlDialog" :disabled="isDownloading"
            class="px-4 py-2 rounded-md text-sm text-[#424242] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            取消
          </button>
          <button @click="handleUrlSubmit" :disabled="isDownloading || !urlInput.trim()"
            class="px-4 py-2 rounded-md text-sm bg-blue-500 text-white hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {{ isDownloading ? '下载中...' : '下载' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped></style>
