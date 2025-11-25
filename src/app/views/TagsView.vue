<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Plus, Edit2, Trash2, Tag as TagIcon } from 'lucide-vue-next';
import BaseModal from '@/app/components/BaseModal.vue';

interface Tag {
    id: number;
    name: string;
    color?: string;
    description?: string;
    asset_count: number;
    usage_count: number;
}

const tags = ref<Tag[]>([]);
const loading = ref(false);

// Modal states
const showCreateModal = ref(false);
const showEditModal = ref(false);
const showDeleteModal = ref(false);
const currentTag = ref<Tag | null>(null);

// Form data
const formData = ref({
    name: '',
    color: '#3b82f6',
    description: '',
});

const predefinedColors = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
    '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
    '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
    '#ec4899', '#f43f5e', '#64748b', '#6b7280', '#000000',
];

// Load tags
const loadTags = async () => {
    loading.value = true;
    try {
        const res = await window.electronAPI.tag.getAll();
        if (res.success) {
            tags.value = res.data;
        }
    } catch (error) {
        console.error('Failed to load tags:', error);
    } finally {
        loading.value = false;
    }
};

// Open create modal
const openCreateModal = () => {
    formData.value = {
        name: '',
        color: '#3b82f6',
        description: '',
    };
    showCreateModal.value = true;
};

// Create tag
const createTag = async () => {
    if (!formData.value.name.trim()) return;

    try {
        const res = await window.electronAPI.tag.create(
            formData.value.name.trim(),
            formData.value.color,
            formData.value.description.trim() || undefined
        );
        if (res.success) {
            showCreateModal.value = false;
            await loadTags();
        }
    } catch (error) {
        console.error('Failed to create tag:', error);
    }
};

// Open edit modal
const openEditModal = (tag: Tag) => {
    currentTag.value = tag;
    formData.value = {
        name: tag.name,
        color: tag.color || '#3b82f6',
        description: tag.description || '',
    };
    showEditModal.value = true;
};

// Update tag
const updateTag = async () => {
    if (!currentTag.value || !formData.value.name.trim()) return;

    try {
        const res = await window.electronAPI.tag.update(currentTag.value.id, {
            name: formData.value.name.trim(),
            color: formData.value.color,
            description: formData.value.description.trim() || undefined,
        });
        if (res.success) {
            showEditModal.value = false;
            await loadTags();
        }
    } catch (error) {
        console.error('Failed to update tag:', error);
    }
};

// Open delete modal
const openDeleteModal = (tag: Tag) => {
    currentTag.value = tag;
    showDeleteModal.value = true;
};

// Delete tag
const deleteTag = async () => {
    if (!currentTag.value) return;

    try {
        const res = await window.electronAPI.tag.delete(currentTag.value.id);
        if (res.success) {
            showDeleteModal.value = false;
            await loadTags();
        }
    } catch (error) {
        console.error('Failed to delete tag:', error);
    }
};

onMounted(() => {
    loadTags();
});
</script>

<template>
    <div class="h-full flex flex-col bg-white dark:bg-neutral-900">
        <!-- Header -->
        <header class="h-14 px-6 flex items-center justify-between flex-shrink-0">
            <div class="flex items-center gap-3">
                <TagIcon class="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                <h1 class="text-lg font-medium text-[#333333] dark:text-white">标签管理</h1>
                <span class="text-sm text-neutral-500 dark:text-neutral-400">{{ tags.length }} 个标签</span>
            </div>
            <button @click="openCreateModal"
                class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors flex items-center gap-2">
                <Plus class="w-4 h-4" />
                新建标签
            </button>
        </header>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto p-6">
            <div v-if="loading" class="flex items-center justify-center h-64">
                <div class="text-neutral-500 dark:text-neutral-400">加载中...</div>
            </div>

            <div v-else-if="tags.length === 0"
                class="flex flex-col items-center justify-center h-64 text-neutral-500 dark:text-neutral-400">
                <TagIcon class="w-16 h-16 mb-4 opacity-50" />
                <p class="text-lg mb-2">暂无标签</p>
                <p class="text-sm">点击右上角按钮创建第一个标签</p>
            </div>

            <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                <div v-for="tag in tags" :key="tag.id"
                    class="p-4 border border-[#e5e5e5] dark:border-neutral-800 rounded-lg hover:border-blue-500 dark:hover:border-blue-500 transition-all cursor-pointer group bg-white dark:bg-neutral-800/50">
                    <div class="flex items-start justify-between mb-3">
                        <div class="flex items-center gap-2 flex-1 min-w-0">
                            <div class="w-3 h-3 rounded-full flex-shrink-0"
                                :style="{ backgroundColor: tag.color || '#3b82f6' }"></div>
                            <span class="font-medium text-[#333333] dark:text-neutral-200 truncate">{{ tag.name
                            }}</span>
                        </div>
                    </div>

                    <div class="text-xs text-neutral-500 dark:text-neutral-400 mb-3">
                        <span>{{ tag.asset_count }} 个资源</span>
                    </div>

                    <div v-if="tag.description"
                        class="text-xs text-neutral-600 dark:text-neutral-400 mb-3 line-clamp-2">
                        {{ tag.description }}
                    </div>

                    <div class="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button @click.stop="openEditModal(tag)"
                            class="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded transition-colors"
                            title="编辑">
                            <Edit2 class="w-3.5 h-3.5" />
                        </button>
                        <button @click.stop="openDeleteModal(tag)"
                            class="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded transition-colors"
                            title="删除">
                            <Trash2 class="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modals -->
        <Teleport to="body">
            <!-- Create Modal -->
            <BaseModal :show="showCreateModal" title="新建标签" confirm-text="创建" @close="showCreateModal = false"
                @confirm="createTag">
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            标签名称 <span class="text-red-500">*</span>
                        </label>
                        <input v-model="formData.name" type="text" placeholder="请输入标签名称..."
                            class="w-full px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200 placeholder-neutral-400"
                            @keyup.enter="createTag" autofocus />
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            标签颜色
                        </label>
                        <div class="flex items-center gap-3 mb-2">
                            <input v-model="formData.color" type="color"
                                class="w-12 h-10 rounded border border-[#e5e5e5] dark:border-neutral-700 cursor-pointer" />
                            <input v-model="formData.color" type="text"
                                class="flex-1 px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200" />
                        </div>
                        <div class="grid grid-cols-10 gap-2">
                            <button v-for="color in predefinedColors" :key="color" @click="formData.color = color"
                                class="w-8 h-8 rounded border-2 transition-all hover:scale-110"
                                :class="formData.color === color ? 'border-neutral-900 dark:border-white' : 'border-transparent'"
                                :style="{ backgroundColor: color }"></button>
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            描述
                        </label>
                        <textarea v-model="formData.description" placeholder="请输入标签描述..." rows="3"
                            class="w-full px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200 placeholder-neutral-400 resize-none"></textarea>
                    </div>
                </div>
            </BaseModal>

            <!-- Edit Modal -->
            <BaseModal :show="showEditModal" title="编辑标签" confirm-text="保存" @close="showEditModal = false"
                @confirm="updateTag">
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            标签名称 <span class="text-red-500">*</span>
                        </label>
                        <input v-model="formData.name" type="text" placeholder="请输入标签名称..."
                            class="w-full px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200 placeholder-neutral-400"
                            @keyup.enter="updateTag" />
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            标签颜色
                        </label>
                        <div class="flex items-center gap-3 mb-2">
                            <input v-model="formData.color" type="color"
                                class="w-12 h-10 rounded border border-[#e5e5e5] dark:border-neutral-700 cursor-pointer" />
                            <input v-model="formData.color" type="text"
                                class="flex-1 px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200" />
                        </div>
                        <div class="grid grid-cols-10 gap-2">
                            <button v-for="color in predefinedColors" :key="color" @click="formData.color = color"
                                class="w-8 h-8 rounded border-2 transition-all hover:scale-110"
                                :class="formData.color === color ? 'border-neutral-900 dark:border-white' : 'border-transparent'"
                                :style="{ backgroundColor: color }"></button>
                        </div>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                            描述
                        </label>
                        <textarea v-model="formData.description" placeholder="请输入标签描述..." rows="3"
                            class="w-full px-3 py-2 bg-[#fafafa] dark:bg-neutral-900 border border-[#e5e5e5] dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-[#333333] dark:text-neutral-200 placeholder-neutral-400 resize-none"></textarea>
                    </div>
                </div>
            </BaseModal>

            <!-- Delete Confirmation Modal -->
            <BaseModal :show="showDeleteModal" title="删除标签" confirm-text="删除" @close="showDeleteModal = false"
                @confirm="deleteTag">
                <p class="text-sm text-neutral-600 dark:text-neutral-400">
                    确定要删除标签 <strong class="text-[#333333] dark:text-neutral-200">{{ currentTag?.name }}</strong> 吗？
                    <span v-if="currentTag && currentTag.asset_count > 0" class="text-red-500">
                        这将从 {{ currentTag.asset_count }} 个资源中移除此标签。
                    </span>
                    此操作无法撤销。
                </p>
            </BaseModal>
        </Teleport>
    </div>
</template>

<style scoped>
.line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
</style>
