import { defineStore } from 'pinia'

export type Theme = 'system' | 'light' | 'dark'

export interface AssetItem {
  id: string
  url: string
  width: number
  height: number
  title?: string
  description?: string
  isFavorite?: boolean
  rating?: number
  tags?: Tag[]
  assetType?: string // 资源类型：'image', 'article' 等
}

export interface Tag {
  id: number
  name: string
  color?: string
  description?: string
}

export interface Collection {
  id: number
  uuid: string
  name: string
  description?: string
  parentId?: number
  asset_count?: number
  children?: Collection[]
}

export const useAppStore = defineStore('app', {
  state: () => ({
    config: {} as any,
    showLeftSidebar: true,
    showRightSidebar: false,
    leftSidebarWidth: 240,
    rightSidebarWidth: 240,
    theme: 'system' as Theme,
    systemTheme: 'dark' as 'light' | 'dark',
    selectedImage: null as AssetItem | null,
    dominantColors: [] as string[], // 当前选中图片的主色调
    refreshTrigger: 0, // 用于触发图片列表刷新
    searchQuery: '', // 搜索关键词
    collections: [] as Collection[], // 集合列表
    selectedCollectionId: null as number | null, // 当前选中的集合 ID
    selectedViewType: 'all' as 'all' | 'uncategorized' | 'untagged' | 'recycle-bin' | null, // 当前选中的视图类型
  }),
  getters: {
    currentTheme: (state) => {
      if (state.theme === 'system') {
        return state.systemTheme
      }
      return state.theme
    },
    flatCollections: (state) => {
      const flatten = (collections: Collection[]): Collection[] => {
        return collections.reduce((acc, c) => {
          acc.push(c)
          if (c.children && c.children.length > 0) {
            acc.push(...flatten(c.children))
          }
          return acc
        }, [] as Collection[])
      }
      return flatten(state.collections)
    }
  },
  actions: {
    hello() {
      return 'Hello from app store!'
    },
    toggleLeftSidebar() {
      this.showLeftSidebar = !this.showLeftSidebar
    },
    toggleRightSidebar() {
      this.showRightSidebar = !this.showRightSidebar
    },
    setLeftSidebarWidth(width: number) {
      // 限制最小宽度为 200px，最大宽度为 600px
      this.leftSidebarWidth = Math.max(200, Math.min(600, width))
    },
    setRightSidebarWidth(width: number) {
      // 限制最小宽度为 200px，最大宽度为 600px
      this.rightSidebarWidth = Math.max(200, Math.min(600, width))
    },
    async setTheme(theme: Theme) {
      this.theme = theme
      // 保存到 localStorage
      localStorage.setItem('yogu-box-theme', theme)
      // 通知主进程更新窗口主题
      await this.updateWindowTheme()
    },
    async setSystemTheme(theme: 'light' | 'dark') {
      this.systemTheme = theme
      // 如果是跟随系统主题模式，也需要更新窗口
      if (this.theme === 'system') {
        await this.updateWindowTheme()
      }
    },
    async updateWindowTheme() {
      // 通知主进程更新标题栏按钮颜色
      const currentTheme = this.currentTheme
      try {
        await window.electronAPI.window.updateTheme(currentTheme)
      } catch (error) {
        console.error('Failed to update window theme:', error)
      }
    },
    async initTheme() {
      // 从 localStorage 读取主题设置
      const savedTheme = localStorage.getItem('yogu-box-theme') as Theme
      if (savedTheme && ['system', 'light', 'dark'].includes(savedTheme)) {
        this.theme = savedTheme
      }

      // 检测系统主题
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')
      this.systemTheme = prefersDark.matches ? 'dark' : 'light'

      // 监听系统主题变化
      prefersDark.addEventListener('change', async (e) => {
        await this.setSystemTheme(e.matches ? 'dark' : 'light')
      })

      // 初始化时更新窗口主题
      await this.updateWindowTheme()
    },
    setSelectedImage(image: AssetItem | null) {
      this.selectedImage = image
      // 如果选中了图片，显示右侧边栏；如果取消选中，可以隐藏右侧边栏
      if (image) {
        this.showRightSidebar = true
      }
    },
    clearSelectedImage() {
      this.selectedImage = null
      this.showRightSidebar = false
      this.dominantColors = []
    },
    setDominantColors(colors: string[]) {
      this.dominantColors = colors
    },
    triggerRefresh() {
      this.refreshTrigger++
    },
    setSearchQuery(query: string) {
      this.searchQuery = query
    },


    // --- 集合相关 ---
    async loadCollections() {
      try {
        const response = await window.electronAPI.collection.getAll()
        if (response.success) {
          this.collections = this.buildCollectionTree(response.data)
        }
      } catch (error) {
        console.error('Failed to load collections:', error)
      }
    },

    buildCollectionTree(collections: any[]) {
      const map = new Map<number, Collection>()
      const roots: Collection[] = []

      // 首先创建所有节点
      collections.forEach(c => {
        map.set(c.id, { ...c, children: [] })
      })

      // 构建树结构
      collections.forEach(c => {
        const node = map.get(c.id)!
        if (c.parent_id) {
          const parent = map.get(c.parent_id)
          if (parent) {
            parent.children!.push(node)
          } else {
            roots.push(node)
          }
        } else {
          roots.push(node)
        }
      })

      return roots
    },

    async createCollection(name: string, parentId?: number) {
      try {
        const response = await window.electronAPI.collection.create({ name, parentId })
        if (response.success) {
          await this.loadCollections()
          return response.data
        }
      } catch (error) {
        console.error('Failed to create collection:', error)
        throw error
      }
    },

    async deleteCollection(id: number) {
      try {
        const response = await window.electronAPI.collection.delete(id)
        if (response.success) {
          await this.loadCollections()
          if (this.selectedCollectionId === id) {
            this.selectedCollectionId = null
          }
        }
      } catch (error) {
        console.error('Failed to delete collection:', error)
        throw error
      }
    },

    setSelectedCollection(id: number | null) {
      this.selectedCollectionId = id
      // 切换集合时，可能需要清空搜索或重置其他状态
      this.triggerRefresh()
    },

    setSelectedViewType(viewType: 'all' | 'uncategorized' | 'untagged' | 'recycle-bin' | null) {
      this.selectedViewType = viewType
      // 切换视图时，清空集合选择
      if (viewType) {
        this.selectedCollectionId = null
      }
      this.triggerRefresh()
    }
  },
})