<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAppStore } from '@/app/stores/app.store';
import {
  Images,
  FileQuestion,
  Tag,
  Bookmark,
  Trash2,
  Lightbulb,
  Briefcase,
  GraduationCap,
  Folder,
  ChevronDown,
  ChevronRight,
  Plus
} from 'lucide-vue-next';
import BaseModal from './BaseModal.vue';

const appStore = useAppStore();
const router = useRouter();

// 选中项
const selectedItem = ref('ai-charms');

// 文件夹展开状态
const expandedFolders = ref<Record<string, boolean>>({});

// 统计数据
const stats = ref({
  totalAssets: 0,
  totalImages: 0,
  totalVideos: 0,
  totalFavorites: 0,
  totalTags: 0,
  totalUncategorized: 0,
  totalUntagged: 0,
  totalRecycleBin: 0
});

const toggleFolder = (folderId: number) => {
  expandedFolders.value[folderId] = !expandedFolders.value[folderId];
};

const handleGeneralItemClick = (itemId: string) => {
  selectedItem.value = itemId;
  appStore.setSelectedCollection(null); // Clear collection selection

  // Set the view type based on the selected item
  if (itemId === 'all') {
    appStore.setSelectedViewType('all');
  } else if (itemId === 'uncategorized') {
    appStore.setSelectedViewType('uncategorized');
  } else if (itemId === 'untagged') {
    appStore.setSelectedViewType('untagged');
  } else if (itemId === 'recycle-bin') {
    appStore.setSelectedViewType('recycle-bin');
  } else {
    appStore.setSelectedViewType(null);
  }

  if (itemId === 'tag-management') {
    router.push({ name: 'tags' });
  } else {
    router.push({ name: 'home' });
  }
};

const handleCollectionClick = (collection: any) => {
  selectedItem.value = `collection-${collection.id}`;
  appStore.setSelectedCollection(collection.id);
  router.push({ name: 'home' });
};

// Modal states
const showCreateModal = ref(false);
const newCollectionName = ref('');
const showDeleteModal = ref(false);
const collectionToDelete = ref<number | null>(null);

const createCollectionParentId = ref<number | null>(null);

const openCreateModal = (parentId: number | null = null) => {
  newCollectionName.value = '';
  createCollectionParentId.value = parentId;
  showCreateModal.value = true;
};

const confirmCreateCollection = async () => {
  if (newCollectionName.value.trim()) {
    await appStore.createCollection(newCollectionName.value.trim(), createCollectionParentId.value ?? undefined);
    showCreateModal.value = false;
    createCollectionParentId.value = null;
    await loadStats(); // 刷新统计数据
  }
};

const openDeleteModal = (id: number, event: Event) => {
  event.stopPropagation();
  collectionToDelete.value = id;
  showDeleteModal.value = true;
};

const confirmDeleteCollection = async () => {
  if (collectionToDelete.value !== null) {
    await appStore.deleteCollection(collectionToDelete.value);
    showDeleteModal.value = false;
    collectionToDelete.value = null;
    await loadStats(); // 刷新统计数据
  }
};

// 加载统计数据
const loadStats = async () => {
  try {
    // 并行调用所有计数接口
    const [
      allAssetsResponse,
      uncategorizedResponse,
      untaggedResponse,
      deletedResponse,
      tagsResponse
    ] = await Promise.all([
      window.electronAPI.asset.countAll(),
      window.electronAPI.asset.countUncategorized(),
      window.electronAPI.asset.countUntagged(),
      window.electronAPI.asset.countDeleted(),
      window.electronAPI.tag.getAll()
    ]);

    // 提取实际数据并赋值
    stats.value = {
      totalAssets: allAssetsResponse?.data || 0,
      totalImages: 0, // 暂时不需要
      totalVideos: 0, // 暂时不需要
      totalFavorites: 0, // 暂时不需要
      totalTags: tagsResponse?.data?.length || 0,
      totalUncategorized: uncategorizedResponse?.data || 0,
      totalUntagged: untaggedResponse?.data || 0,
      totalRecycleBin: deletedResponse?.data || 0
    };

    console.log('Stats loaded:', {
      all: stats.value.totalAssets,
      uncategorized: stats.value.totalUncategorized,
      untagged: stats.value.totalUntagged,
      tags: stats.value.totalTags,
      deleted: stats.value.totalRecycleBin
    });
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
};

onMounted(() => {
  appStore.loadCollections();
  loadStats();
});

const handleSubItemClick = (subItemId: string) => {
  selectedItem.value = subItemId;
  // 导航到 home 页面
  router.push({ name: 'home' });
};

// 通用分类项 - 使用计算属性动态生成
const generalItems = computed(() => [
  { id: 'all', label: '全部', icon: Images, count: stats.value.totalAssets },
  { id: 'uncategorized', label: '未分类', icon: FileQuestion, count: stats.value.totalUncategorized || null },
  { id: 'untagged', label: '未标签', icon: Tag, count: stats.value.totalUntagged || null },
  { id: 'tag-management', label: '标签管理', icon: Bookmark, count: stats.value.totalTags },
  { id: 'recycle-bin', label: '回收站', icon: Trash2, count: stats.value.totalRecycleBin || null }
]);


</script>

<template>
  <aside :style="{ width: `${appStore.leftSidebarWidth}px` }"
    class="bg-[#f3f3f3] dark:bg-neutral-900 border-r border-[#e5e5e5] dark:border-neutral-800 flex flex-col flex-shrink-0 overflow-y-auto">
    <nav class="flex-1 px-3 py-4">
      <!-- 通用分类 -->
      <ul class="space-y-0.5 mb-4">
        <li v-for="item in generalItems" :key="item.id">
          <button @click="handleGeneralItemClick(item.id)" :class="[
            'w-full flex items-center gap-2.5 px-3 py-2 rounded-md transition-colors',
            'text-[#333333] hover:bg-[#e8e8e8] hover:text-black',
            'dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
            selectedItem === item.id && 'bg-neutral-200 dark:bg-neutral-800'
          ]">
            <component :is="item.icon" class="w-4 h-4 flex-shrink-0" />
            <span class="flex-1 text-left text-sm">{{ item.label }}</span>
            <span v-if="item.count !== null" class="text-xs text-neutral-500 dark:text-neutral-400 ml-auto">
              {{ item.count }}
            </span>
          </button>
        </li>
      </ul>

      <!-- 智能文件夹标题 -->
      <div
        class="px-3 py-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-1">
        智能文件夹
      </div>

      <!-- 文件夹标题 -->
      <div
        class="px-3 py-1.5 flex items-center justify-between text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-1 group">
        <span>文件夹</span>
        <button @click="() => openCreateModal(null)"
          class="opacity-0 group-hover:opacity-100 hover:text-black dark:hover:text-white transition-opacity"
          title="新建文件夹">
          <Plus class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- 文件夹列表 -->
      <ul class="space-y-0.5">
        <li v-for="collection in appStore.collections" :key="collection.id">
          <!-- 文件夹主项 -->
          <div @click="handleCollectionClick(collection)" :class="[
            'w-full flex items-center gap-1 px-3 py-2 rounded-md transition-colors cursor-pointer group',
            'text-[#333333] hover:bg-[#e8e8e8] hover:text-black',
            'dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
            selectedItem === `collection-${collection.id}` && 'bg-neutral-200 dark:bg-neutral-800'
          ]">
            <button v-if="collection.children && collection.children.length > 0"
              @click.stop="toggleFolder(collection.id)" class="p-0.5 hover:bg-black/5 dark:hover:bg-white/10 rounded">
              <component :is="expandedFolders[collection.id] ? ChevronDown : ChevronRight"
                class="w-3 h-3 flex-shrink-0" />
            </button>
            <span v-else class="w-3 h-3 mx-0.5"></span>

            <Folder class="w-4 h-4 flex-shrink-0 text-blue-500 dark:text-blue-400" />
            <span class="flex-1 text-left text-sm truncate">{{ collection.name }}</span>
            <span v-if="collection.asset_count" class="text-xs text-neutral-500 dark:text-neutral-400">
              {{ collection.asset_count }}
            </span>

            <!-- 新建子集合按钮 -->
            <button @click.stop="() => openCreateModal(collection.id)"
              class="opacity-0 group-hover:opacity-100 p-1 hover:text-blue-500 transition-opacity" title="新建子集合">
              <Plus class="w-3.5 h-3.5" />
            </button>

            <!-- 删除按钮 -->
            <button @click="openDeleteModal(collection.id, $event)"
              class="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-opacity">
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>

          <!-- 子文件夹 -->
          <ul v-if="expandedFolders[collection.id] && collection.children" class="ml-8 mt-0.5 space-y-0.5">
            <li v-for="subItem in collection.children" :key="subItem.id">
              <div @click="handleCollectionClick(subItem)" :class="[
                'w-full flex items-center gap-1 px-3 py-2 rounded-md transition-colors cursor-pointer group',
                'text-[#333333] hover:bg-[#e8e8e8] hover:text-black',
                'dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
                selectedItem === `collection-${subItem.id}` && 'bg-neutral-200 dark:bg-neutral-800 text-pink-500 dark:text-pink-400'
              ]">
                <Folder class="w-4 h-4 flex-shrink-0 text-purple-500 dark:text-purple-400" />
                <span class="flex-1 text-left text-sm truncate">{{ subItem.name }}</span>
                <span v-if="subItem.asset_count" class="text-xs text-neutral-500 dark:text-neutral-400">
                  {{ subItem.asset_count }}
                </span>

                <!-- 删除按钮 -->
                <button @click="openDeleteModal(subItem.id, $event)"
                  class="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-opacity">
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          </ul>
        </li>
      </ul>
    </nav>

    <Teleport to="body">
      <!-- Create Collection Modal -->
      <BaseModal :show="showCreateModal" :title="createCollectionParentId ? '新建子集合' : '新建集合'" confirm-text="创建"
        @close="showCreateModal = false" @confirm="confirmCreateCollection">
        <div class="space-y-3">
          <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            集合名称
          </label>
          <input v-model="newCollectionName" type="text" placeholder="请输入集合名称..."
            class="w-full px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200 placeholder-neutral-400"
            @keyup.enter="confirmCreateCollection" autofocus />
        </div>
      </BaseModal>

      <!-- Delete Confirmation Modal -->
      <BaseModal :show="showDeleteModal" title="删除集合" confirm-text="删除" @close="showDeleteModal = false"
        @confirm="confirmDeleteCollection">
        <p class="text-sm text-neutral-600 dark:text-neutral-400">
          确定要删除这个集合吗？此操作无法撤销。
        </p>
      </BaseModal>
    </Teleport>
  </aside>
</template>
