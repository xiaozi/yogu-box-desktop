<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/app/stores/app.store'
import type { AssetItem } from '@/app/stores/app.store'
import { ImageOff, Trash2, FolderPlus, ChevronRight, FolderMinus, FileText, Edit } from 'lucide-vue-next'

const appStore = useAppStore()
const router = useRouter()

// 从数据库加载的图片数据
const images = ref<AssetItem[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const imageLoadStates = ref<Record<string, { loading: boolean; error: boolean }>>({})

const containerRef = ref<HTMLElement | null>(null)
const columns = ref<AssetItem[][]>([[], [], []])
const columnCount = ref(3)
const gap = 16 // 列间距

// 右击菜单状态
const contextMenu = ref({
  show: false,
  x: 0,
  y: 0,
  imageId: '',
  assetType: 'image',
  showCollections: false,
  submenuDirection: 'right'
})

// 从数据库加载图片
const loadImages = async () => {
  try {
    loading.value = true
    error.value = null

    let response;
    if (appStore.searchQuery) {
      // 使用搜索 API
      response = await window.electronAPI.asset.search(appStore.searchQuery);
    } else if (appStore.selectedCollectionId) {
      // 获取集合中的图片
      response = await window.electronAPI.collection.getAssets(appStore.selectedCollectionId, {
        limit: 50,
        offset: 0
      });
    } else if (appStore.selectedViewType === 'recycle-bin') {
      // 获取回收站中的图片
      response = await window.electronAPI.asset.getDeleted({
        limit: 50,
        offset: 0,
        orderBy: 'updated_at',
        order: 'DESC'
      });
    } else if (appStore.selectedViewType === 'uncategorized') {
      // TODO: 实现获取未分类资源的 API
      // 暂时使用 getAll，后续需要添加专门的 API
      response = await window.electronAPI.asset.getAll({
        limit: 50,
        orderBy: 'created_at',
        order: 'DESC'
      });
    } else if (appStore.selectedViewType === 'untagged') {
      // TODO: 实现获取未标签资源的 API
      // 暂时使用 getAll，后续需要添加专门的 API
      response = await window.electronAPI.asset.getAll({
        limit: 50,
        orderBy: 'created_at',
        order: 'DESC'
      });
    } else {
      // 调用 Electron API 获取所有资源（默认显示全部）
      response = await window.electronAPI.asset.getAll({
        limit: 50,
        orderBy: 'created_at',
        order: 'DESC'
      })
    }

    if (response.success && response.data) {
      console.log(response.data)
      // 转换数据库数据为 AssetItem
      // Helper to convert absolute file system paths to asset URLs for Electron renderer
      const toFileUrl = (path: string | null) => {
        if (!path) return '';
        // 将 Windows 反斜杠转换为正斜杠，并对特殊字符进行 URI 编码
        // 但保留路径分隔符
        const normalizedPath = path.replace(/\\/g, '/');
        // 对路径中的特殊字符进行编码（空格、中文等）
        const encodedPath = normalizedPath.split('/').map(segment => encodeURIComponent(segment)).join('/');
        return `asset://${encodedPath}`;
      };

      images.value = response.data.map((item: any) => {
        // 根据资源类型设置不同的默认值
        if (item.asset_type === 'article') {
          // 文章类型：使用固定尺寸和占位图
          return {
            id: String(item.id),
            url: toFileUrl(item.thumbnail_path) || '', // 文章可能没有缩略图
            width: 400,
            height: 300,
            title: item.title || `文章 ${item.id}`,
            description: item.description,
            assetType: 'article'
          };
        } else {
          // 图片类型：使用实际尺寸
          return {
            id: String(item.id),
            url: toFileUrl(item.thumbnail_path) || toFileUrl(item.file_path) || `https://picsum.photos/${item.width}/${item.height}?random=${item.id}`,
            width: item.width || 400,
            height: item.height || 600,
            title: item.title || `图片 ${item.id}`,
            description: item.description,
            assetType: item.asset_type || 'image'
          };
        }
      });

      // 为图片类型的资源初始化加载状态（article 类型不需要）
      images.value.forEach(image => {
        if (image.assetType !== 'article') {
          // 检查 URL 是否有效
          if (!image.url || image.url === 'asset://' || image.url.includes('undefined')) {
            console.warn(`Invalid URL for image ${image.id}: ${image.url}`)
            imageLoadStates.value[image.id] = { loading: false, error: true }
          } else {
            console.log(`Initializing load state for image ${image.id}, URL: ${image.url}`)
            initImageLoadState(image.id)
          }
        }
      })

      // 布局图片
      nextTick(() => {
        layoutImages()
      })
    } else {
      error.value = response.error || '加载图片失败'
    }
  } catch (err) {
    console.error('Error loading images:', err)
    error.value = err instanceof Error ? err.message : '加载图片时发生错误'
    nextTick(() => {
      layoutImages()
    })
  } finally {
    loading.value = false
  }
}

// 计算列数（根据容器宽度）
const calculateColumnCount = () => {
  if (!containerRef.value) return
  const containerWidth = containerRef.value.clientWidth
  // 假设每列最小宽度为 180px，加上间距
  const minColumnWidth = 180
  const newColumnCount = Math.max(1, Math.floor((containerWidth + gap) / (minColumnWidth + gap)))
  columnCount.value = Math.min(newColumnCount, 5) // 最多 5 列
}

// 重新布局图片
const layoutImages = () => {
  if (!containerRef.value) return

  // 重置列
  columns.value = Array.from({ length: columnCount.value }, () => [])

  // 计算每列高度
  const columnHeights = new Array(columnCount.value).fill(0)

  // 分配图片到最短的列
  images.value.forEach((image) => {
    const shortestColumnIndex = columnHeights.indexOf(Math.min(...columnHeights))
    columns.value[shortestColumnIndex].push(image)

    // 更新列高度（考虑图片宽高比和容器宽度）
    const columnWidth = (containerRef.value!.clientWidth - gap * (columnCount.value - 1)) / columnCount.value
    const aspectRatio = image.height / image.width
    const imageHeight = columnWidth * aspectRatio
    columnHeights[shortestColumnIndex] += imageHeight + gap
  })
}

// 处理窗口大小变化
let resizeTimer: ReturnType<typeof setTimeout> | null = null
const handleResize = () => {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    calculateColumnCount()
    nextTick(() => {
      layoutImages()
    })
  }, 150)
}

// 图片加载错误处理
const handleImageError = (event: Event, imageId: string) => {
  const img = event.target as HTMLImageElement
  console.log(`Image load error for ${imageId}, src: ${img.src}`)
  // 设置加载状态为错误
  if (imageLoadStates.value[imageId]) {
    imageLoadStates.value[imageId].loading = false
    imageLoadStates.value[imageId].error = true
  }

}

// 图片加载成功处理
const handleImageLoad = (imageId: string) => {
  console.log(`Image loaded successfully: ${imageId}`)
  if (imageLoadStates.value[imageId]) {
    imageLoadStates.value[imageId].loading = false
    imageLoadStates.value[imageId].error = false
  }
}

// 初始化图片加载状态
const initImageLoadState = (imageId: string) => {
  imageLoadStates.value[imageId] = { loading: true, error: false }
}

// 处理图片点击
const handleImageClick = (image: AssetItem) => {
  appStore.setSelectedImage(image)
}

// 处理图片右击
const handleImageContextMenu = (event: MouseEvent, imageId: string, assetType: string = 'image') => {
  event.preventDefault()

  // 菜单尺寸 (根据实际菜单大小设置)
  const menuWidth = 160
  const menuHeight = 50 // 估算高度,根据菜单项数量调整

  // 窗口尺寸
  const windowWidth = window.innerWidth
  const windowHeight = window.innerHeight

  // 计算菜单位置,确保不超出窗口边界
  let x = event.clientX
  let y = event.clientY

  // 检查右边界 - 如果会超出,则菜单右边对齐鼠标位置
  if (x + menuWidth > windowWidth) {
    x = event.clientX - menuWidth
  }

  // 检查底部边界 - 如果会超出,则菜单底部对齐鼠标位置
  if (y + menuHeight > windowHeight) {
    y = event.clientY - menuHeight
  }

  // 确保不超出左边界和顶部边界(留8px边距)
  x = Math.max(8, x)
  y = Math.max(8, y)

  // 计算子菜单方向
  const submenuWidth = 200
  const submenuDirection = (x + menuWidth + submenuWidth > windowWidth) ? 'left' : 'right'

  contextMenu.value = {
    show: true,
    x,
    y,
    imageId,
    assetType,
    showCollections: false,
    submenuDirection
  }
}

const editArticle = () => {
  if (contextMenu.value.imageId && contextMenu.value.assetType === 'article') {
    router.push({
      name: 'article',
      query: { id: contextMenu.value.imageId }
    })
    closeContextMenu()
  }
}

const addToCollection = async (collectionId: number) => {
  if (!contextMenu.value.imageId) return

  try {
    const assetId = parseInt(contextMenu.value.imageId)
    await window.electronAPI.collection.addAssets(collectionId, [assetId])
    // Optionally show success message
    alert('已添加到集合')
  } catch (error) {
    console.error('Failed to add to collection:', error)
    alert('添加失败')
  } finally {
    closeContextMenu()
  }
}

const removeFromCollection = async () => {
  if (!contextMenu.value.imageId || !appStore.selectedCollectionId) return

  try {
    const assetId = parseInt(contextMenu.value.imageId)
    await window.electronAPI.collection.removeAssets(appStore.selectedCollectionId, [assetId])

    // Remove from local list
    images.value = images.value.filter(img => img.id !== contextMenu.value.imageId)
    nextTick(() => layoutImages())
  } catch (error) {
    console.error('Failed to remove from collection:', error)
    alert('移除失败')
  } finally {
    closeContextMenu()
  }
}

// 关闭右击菜单
const closeContextMenu = () => {
  contextMenu.value.show = false
}

// 删除图片
const deleteImage = async () => {
  if (!contextMenu.value.imageId) return

  try {
    let response;

    // 如果在回收站视图中，使用永久删除；否则使用软删除
    if (appStore.selectedViewType === 'recycle-bin') {
      response = await window.electronAPI.asset.permanentlyDeleteImage(contextMenu.value.imageId)
    } else {
      response = await window.electronAPI.asset.deleteImage(contextMenu.value.imageId)
    }

    if (response.success) {
      // 从列表中移除图片
      images.value = images.value.filter(img => img.id !== contextMenu.value.imageId)
      // 重新布局
      nextTick(() => {
        layoutImages()
      })
    } else {
      console.error('删除图片失败:', response.error)
      alert('删除图片失败: ' + (response.error || '未知错误'))
    }
  } catch (err) {
    console.error('删除图片时发生错误:', err)
    alert('删除图片时发生错误')
  } finally {
    closeContextMenu()
  }
}

// 拖拽相关状态和处理
const isDragging = ref(false)
const dragCounter = ref(0)

const handleDragEnter = (event: DragEvent) => {
  event.preventDefault()
  dragCounter.value++
  isDragging.value = true
}

const handleDragLeave = (event: DragEvent) => {
  event.preventDefault()
  dragCounter.value--
  if (dragCounter.value <= 0) {
    isDragging.value = false
    dragCounter.value = 0
  }
}

const handleDragOver = (event: DragEvent) => {
  event.preventDefault()
}

const handleDrop = async (event: DragEvent) => {
  event.preventDefault()
  isDragging.value = false
  dragCounter.value = 0

  const files = event.dataTransfer?.files
  if (!files || files.length === 0) return

  // 获取文件路径
  const filePaths = Array.from(files)
    .map(file => window.electronAPI.file.getPath(file))
    .filter(path => !!path)

  if (filePaths.length === 0) return

  try {
    // 导入文件
    const importResponse = await window.electronAPI.file.import(filePaths)

    if (!importResponse.success) {
      console.error('导入文件失败:', importResponse.error)
      return
    }

    const result = importResponse.data
    console.log(`导入完成: 成功 ${result.success} 个，失败 ${result.failed} 个`)

    if (result.errors && result.errors.length > 0) {
      console.error('导入错误:', result.errors)
    }

    // 触发图片列表刷新
    if (result.success > 0) {
      appStore.triggerRefresh()
    }
  } catch (error) {
    console.error('添加文件时发生错误:', error)
  }
}


// 监听刷新触发器
watch(() => appStore.refreshTrigger, () => {
  loadImages()
})

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  calculateColumnCount()
  loadImages()

  if (containerRef.value) {
    resizeObserver = new ResizeObserver(() => {
      handleResize()
    })
    resizeObserver.observe(containerRef.value)
  }

  // 添加全局拖拽监听
  window.addEventListener('dragenter', handleDragEnter)
  window.addEventListener('dragleave', handleDragLeave)
  window.addEventListener('dragover', handleDragOver)
  window.addEventListener('drop', handleDrop)
})

onUnmounted(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }

  // 移除全局拖拽监听
  window.removeEventListener('dragenter', handleDragEnter)
  window.removeEventListener('dragleave', handleDragLeave)
  window.removeEventListener('dragover', handleDragOver)
  window.removeEventListener('drop', handleDrop)
})
</script>

<template>
  <div ref="containerRef" class="min-h-full p-4 border-2 border-transparent transition-all duration-200"
    :class="{ 'border-blue-500 border-dashed bg-blue-50/50 dark:bg-blue-900/20': isDragging }">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex items-center justify-center h-64">
      <div class="text-center">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-2"></div>
        <p class="text-neutral-500 dark:text-neutral-400">加载中...</p>
      </div>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="flex items-center justify-center h-64">
      <div class="text-center">
        <p class="text-red-500 mb-2">{{ error }}</p>
        <button @click="loadImages"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
          重试
        </button>
      </div>
    </div>

    <!-- 图片网格 -->
    <div v-else-if="images.length > 0" class="masonry-container" :style="{ gap: `${gap}px` }">
      <div v-for="(column, columnIndex) in columns" :key="columnIndex" class="masonry-column"
        :style="{ gap: `${gap}px` }">
        <div v-for="image in column" :key="image.id" class="masonry-item group cursor-pointer"
          @click="handleImageClick(image)" @contextmenu="(e) => handleImageContextMenu(e, image.id, image.assetType)">
          <div
            class="relative overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-800 transition-all duration-300"
            :style="{ aspectRatio: `${image.width} / ${image.height}` }">

            <!-- 加载占位符 -->
            <div v-if="imageLoadStates[image.id]?.loading"
              class="absolute inset-0 flex items-center justify-center bg-neutral-200 dark:bg-neutral-700 z-10">
              <div class="flex flex-col items-center gap-2">
                <div class="w-8 h-8 border-2 border-neutral-400 border-t-transparent rounded-full animate-spin"></div>
                <span class="text-xs text-neutral-500 dark:text-neutral-400">加载中...</span>
              </div>
            </div>

            <!-- 错误占位符 -->
            <div v-if="imageLoadStates[image.id]?.error"
              class="absolute inset-0 flex items-center justify-center bg-neutral-200 dark:bg-neutral-700 z-10">
              <div class="flex flex-col items-center gap-2 text-neutral-500 dark:text-neutral-400">
                <ImageOff class="w-12 h-12" />
                <span class="text-xs">图片加载失败</span>
              </div>
            </div>

            <!-- 文章类型占位符 -->
            <div v-if="image.assetType === 'article'"
              class="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 z-10">
              <div class="flex flex-col items-center gap-3 text-blue-600 dark:text-blue-400">
                <FileText class="w-16 h-16" />
                <span class="text-sm font-medium">文章</span>
              </div>
            </div>

            <!-- 实际图片 -->
            <img v-if="image.assetType !== 'article'" :src="image.url" :alt="image.title || `图片 ${image.id}`"
              class="w-full h-full object-cover" @error="(e) => handleImageError(e, image.id)"
              @load="() => handleImageLoad(image.id)" />

            <!-- 标题 -->
            <div v-if="image.title"
              class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <p class="text-white text-sm font-medium line-clamp-2">{{ image.title }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="flex items-center justify-center h-64">
      <p class="text-neutral-400 dark:text-neutral-500">暂无图片</p>
    </div>

    <!-- 右击菜单 -->
    <Teleport to="body">
      <div v-if="contextMenu.show" @click="closeContextMenu" class="fixed inset-0 z-50"
        style="background: transparent;">
        <div :style="{
          position: 'fixed',
          left: `${contextMenu.x}px`,
          top: `${contextMenu.y}px`,
        }" @click.stop
          class="bg-white dark:bg-neutral-800 rounded-lg border border-[#e5e5e5] dark:border-neutral-700 py-1 min-w-[160px]">

          <!-- 编辑文章 (仅文章类型显示) -->
          <button v-if="contextMenu.assetType === 'article'" @click="editArticle"
            class="w-full px-3 py-2 text-left text-sm text-[#333333] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors flex items-center gap-3">
            <Edit class="w-4 h-4" />
            编辑
          </button>

          <div v-if="contextMenu.assetType === 'article'" class="h-px bg-[#e5e5e5] dark:bg-neutral-700 my-1"></div>

          <button @click="deleteImage"
            class="w-full px-3 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors flex items-center gap-3">
            <Trash2 class="w-4 h-4" />
            删除
          </button>

          <div class="h-px bg-[#e5e5e5] dark:bg-neutral-700 my-1"></div>

          <!-- 添加到集合 -->
          <div class="relative group/collection">
            <button
              class="w-full px-3 py-2 text-left text-sm text-[#333333] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors flex items-center justify-between">
              <div class="flex items-center gap-3">
                <FolderPlus class="w-4 h-4 text-[#6c6c6c] dark:text-neutral-400" />
                添加到集合
              </div>
              <ChevronRight class="w-4 h-4 text-[#6c6c6c] dark:text-neutral-400" />
            </button>

            <!-- 集合子菜单 -->
            <div
              class="hidden group-hover/collection:block absolute top-0 w-48 bg-white dark:bg-neutral-800 rounded-lg border border-[#e5e5e5] dark:border-neutral-700 py-1 max-h-64 overflow-y-auto before:content-['']"
              :class="[
                contextMenu.submenuDirection === 'left'
                  ? 'right-full mr-1 before:absolute before:top-0 before:bottom-0 before:-right-2 before:w-2'
                  : 'left-full ml-1 before:absolute before:top-0 before:bottom-0 before:-left-2 before:w-2'
              ]">
              <div v-if="appStore.flatCollections.length === 0" class="px-3 py-2 text-xs text-neutral-500 text-center">
                暂无集合
              </div>
              <template v-else>
                <button v-for="collection in appStore.flatCollections" :key="collection.id"
                  @click="addToCollection(collection.id)"
                  class="w-full px-3 py-2 text-left text-sm text-[#333333] dark:text-neutral-300 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors truncate">
                  {{ collection.name }}
                </button>
              </template>
            </div>
          </div>

          <!-- 从集合移除 (仅在集合视图显示) -->
          <button v-if="appStore.selectedCollectionId" @click="removeFromCollection"
            class="w-full px-3 py-2 text-left text-sm text-orange-600 dark:text-orange-400 hover:bg-[#f5f5f5] dark:hover:bg-neutral-700 transition-colors flex items-center gap-3">
            <FolderMinus class="w-4 h-4" />
            从集合移除
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.masonry-container {
  display: flex;
  width: 100%;
}

.masonry-column {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.masonry-item {
  width: 100%;
  break-inside: avoid;
}
</style>