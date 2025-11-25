<template>
    <div class="h-full flex flex-col bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
        <!-- Header -->
        <header class="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <h1 class="text-xl font-semibold">文章编辑器</h1>
            <div class="flex gap-2">
                <button @click="handleCancel"
                    class="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                    取消
                </button>
                <button @click="handleSave" :disabled="isSaving"
                    class="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed rounded-lg transition-colors shadow-sm">
                    {{ isSaving ? '保存中...' : '保存文章' }}
                </button>
            </div>
        </header>

        <!-- Toolbar -->
        <div v-if="editor"
            class="flex items-center gap-1 px-6 py-1 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 overflow-x-auto">
            <button @click="editor.chain().focus().toggleBold().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('bold'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('bold') }"
                class="p-2 rounded transition-colors" title="粗体">
                <Bold class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().toggleItalic().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('italic'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('italic') }"
                class="p-2 rounded transition-colors" title="斜体">
                <Italic class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().toggleStrike().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('strike'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('strike') }"
                class="p-2 rounded transition-colors" title="删除线">
                <Strikethrough class="w-4 h-4" />
            </button>

            <div class="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1"></div>

            <button @click="editor.chain().focus().toggleHeading({ level: 1 }).run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('heading', { level: 1 }), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('heading', { level: 1 }) }"
                class="p-2 rounded transition-colors" title="标题 1">
                <Heading1 class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('heading', { level: 2 }), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('heading', { level: 2 }) }"
                class="p-2 rounded transition-colors" title="标题 2">
                <Heading2 class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('heading', { level: 3 }), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('heading', { level: 3 }) }"
                class="p-2 rounded transition-colors" title="标题 3">
                <Heading3 class="w-4 h-4" />
            </button>

            <div class="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1"></div>

            <button @click="editor.chain().focus().toggleBulletList().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('bulletList'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('bulletList') }"
                class="p-2 rounded transition-colors" title="无序列表">
                <List class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().toggleOrderedList().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('orderedList'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('orderedList') }"
                class="p-2 rounded transition-colors" title="有序列表">
                <ListOrdered class="w-4 h-4" />
            </button>

            <div class="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1"></div>

            <button @click="editor.chain().focus().toggleCodeBlock().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('codeBlock'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('codeBlock') }"
                class="p-2 rounded transition-colors" title="代码块">
                <Code class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().toggleBlockquote().run()"
                :class="{ 'bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white': editor.isActive('blockquote'), 'text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800': !editor.isActive('blockquote') }"
                class="p-2 rounded transition-colors" title="引用">
                <Quote class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().setHorizontalRule().run()"
                class="p-2 rounded text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                title="分隔线">
                <Minus class="w-4 h-4" />
            </button>

            <div class="w-px h-4 bg-zinc-300 dark:bg-zinc-700 mx-1"></div>

            <button @click="editor.chain().focus().undo().run()" :disabled="!editor.can().chain().focus().undo().run()"
                class="p-2 rounded text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="撤销">
                <Undo class="w-4 h-4" />
            </button>
            <button @click="editor.chain().focus().redo().run()" :disabled="!editor.can().chain().focus().redo().run()"
                class="p-2 rounded text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="重做">
                <Redo class="w-4 h-4" />
            </button>
        </div>

        <!-- Editor Content -->
        <div class="flex-1 overflow-y-auto">
            <editor-content :editor="editor"
                class="prose prose-zinc dark:prose-invert max-w-3xl mx-auto py-8 px-6 outline-none" />
        </div>

        <!-- Toast Notification -->
        <div v-if="showToast"
            class="fixed bottom-6 right-6 px-4 py-3 bg-green-600 text-white rounded-lg shadow-lg flex items-center gap-2 animate-slide-up">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
            <span>{{ toastMessage }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import {
    Bold,
    Italic,
    Strikethrough,
    Heading1,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Code,
    Quote,
    Minus,
    Undo,
    Redo
} from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()
const articleId = ref<number | null>(null)
const isSaving = ref(false)
const showToast = ref(false)
const toastMessage = ref('')
const hasUnsavedChanges = ref(false)
const initialContent = `
    <h2>欢迎使用文章编辑器</h2>
    <p>这是一个基于 Tiptap 构建的现代富文本编辑器。开始在这里撰写您的文章...</p>
    <ul>
      <li>支持丰富的格式化</li>
      <li>简洁优雅的界面</li>
      <li>支持深色模式</li>
    </ul>
  `

const editor = useEditor({
    content: initialContent,
    extensions: [
        StarterKit,
    ],
    editorProps: {
        attributes: {
            class: 'prose prose-zinc dark:prose-invert max-w-none focus:outline-none min-h-[500px]',
        },
    },
    onUpdate: () => {
        // 检测内容是否有变化
        if (editor.value) {
            hasUnsavedChanges.value = editor.value.getHTML() !== initialContent
        }
    }
})

// 显示 Toast 通知
const showToastNotification = (message: string, duration = 3000) => {
    toastMessage.value = message
    showToast.value = true
    setTimeout(() => {
        showToast.value = false
    }, duration)
}

// 取消编辑，返回上一页
const handleCancel = () => {
    // 如果有未保存的更改，显示确认对话框
    if (hasUnsavedChanges.value) {
        const confirmed = confirm('您有未保存的更改，确定要离开吗？')
        if (!confirmed) return
    }
    router.back()
}

// 保存文章
const handleSave = async () => {
    if (!editor.value) return

    isSaving.value = true

    try {
        // 获取编辑器内容
        const htmlContent = editor.value.getHTML()
        const jsonContent = editor.value.getJSON()

        // 从内容中提取标题（如果有 h1 或 h2）
        const tempDiv = document.createElement('div')
        tempDiv.innerHTML = htmlContent
        const h1 = tempDiv.querySelector('h1')
        const h2 = tempDiv.querySelector('h2')
        const title = h1?.textContent || h2?.textContent || '未命名文章'

        // 创建文章数据
        const articleData = {
            title,
            content: htmlContent,
            jsonContent: jsonContent
        }

        // 通过 IPC 保存到数据库
        let result
        if (articleId.value) {
            result = await window.electronAPI.article.update(articleId.value, articleData)
        } else {
            result = await window.electronAPI.article.create(articleData)
        }

        if (result.success) {
            // 显示成功提示
            showToastNotification('文章保存成功！')

            // 重置未保存标记
            hasUnsavedChanges.value = false

            // 延迟返回，让用户看到成功提示
            setTimeout(() => {
                router.back()
            }, 1000)
        } else {
            throw new Error(result.error || '保存失败')
        }
    } catch (error) {
        console.error('保存文章失败:', error)
        showToastNotification('保存文章失败，请重试')
    } finally {
        isSaving.value = false
    }
}

onBeforeUnmount(() => {
    editor.value?.destroy()
})

const loadArticle = async () => {
    const id = route.query.id
    if (id) {
        articleId.value = parseInt(id as string)
        try {
            const result = await window.electronAPI.article.getById(articleId.value)
            if (result.success && result.data) {
                // Set editor content
                if (editor.value) {
                    editor.value.commands.setContent(result.data.content)
                    // Reset unsaved changes flag after setting content
                    // We need to wait for the next tick or give it a moment because setContent triggers onUpdate
                    setTimeout(() => {
                        hasUnsavedChanges.value = false
                    }, 100)
                }
            } else {
                showToastNotification('加载文章失败')
            }
        } catch (error) {
            console.error('Failed to load article:', error)
            showToastNotification('加载文章出错')
        }
    }
}

onMounted(() => {
    loadArticle()
})
</script>

<style>
/* Custom styles for the editor content if needed */
.ProseMirror p.is-editor-empty:first-child::before {
    content: attr(data-placeholder);
    float: left;
    color: #adb5bd;
    pointer-events: none;
    height: 0;
}

/* Toast animation */
@keyframes slide-up {
    from {
        transform: translateY(100%);
        opacity: 0;
    }

    to {
        transform: translateY(0);
        opacity: 1;
    }
}

.animate-slide-up {
    animation: slide-up 0.3s ease-out;
}
</style>
