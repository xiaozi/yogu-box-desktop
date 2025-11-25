import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import HomeView from '@/app/views/HomeView.vue'
import SettingsView from '@/app/views/SettingsView.vue'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: {
        title: 'Yogu Box - 首页'
      }
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsView,
      meta: {
        title: 'Yogu Box - 设置'
      }
    },
    {
      path: '/tags',
      name: 'tags',
      component: () => import('@/app/views/TagsView.vue'),
      meta: {
        title: 'Yogu Box - 标签管理'
      }
    },
    {
      path: '/article',
      name: 'article',
      component: () => import('@/app/views/ArticleView.vue'),
      meta: {
        title: 'Yogu Box - 文章编辑'
      }
    },
  ],
})

export default router
