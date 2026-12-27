<template>
  <van-config-provider :theme="cacheStore.isDark ? 'dark' : 'light'">
  <div id="app">
    <!-- 顶部导航栏 -->
    <van-nav-bar fixed placeholder safe-area-inset-top :title="$t(pageTitle)" class="app-nav-bar">
      <template #right>
        <button type="button" class="nav-action" :aria-label="$t('nav.settings')" @click="handleOpenSettings">
          <van-icon name="setting-o" size="20" />
        </button>
      </template>
    </van-nav-bar>

    <!-- 路由出口 -->
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <keep-alive :include="['AIReview']">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>

    <!-- 底部标签栏 -->
    <van-tabbar :model-value="activeTab" fixed placeholder safe-area-inset-bottom class="app-tab-bar" @change="handleTabChange">
      <van-tabbar-item name="publish" icon="edit">{{ $t('nav.publish') }}</van-tabbar-item>
      <van-tabbar-item name="view" icon="notes-o">{{ $t('nav.view') }}</van-tabbar-item>
      <van-tabbar-item v-if="cacheStore.aiAvailable" name="aiReview" icon="chat-o">{{ $t('nav.aiChat') }}</van-tabbar-item>
    </van-tabbar>

    <UpdateDialog v-model="showUpdate" :info="updateInfo" cancel-text="update.later" />
  </div>
  </van-config-provider>
</template>

<script setup lang="ts">
defineOptions({ name: 'App' })
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCacheStore } from '@/stores/cache'
import UpdateDialog from '@/components/UpdateDialog.vue'
import { checkForUpdate, type UpdateInfo } from '@/utils/update'

const cacheStore = useCacheStore()
const showUpdate = ref(false)
const updateInfo = ref<UpdateInfo | null>(null)

const router = useRouter()

const pageTitle = computed(() => (router.currentRoute.value.meta.title as string) || 'titles.view')

// 记住最后一次查看的日期路由，切走再点「查看笔记」时恢复原日期
const lastViewPath = ref('/view/notes/all')
watch(() => router.currentRoute.value, (route) => {
  if (route.name === 'view' && route.path.startsWith('/view/notes/')) {
    lastViewPath.value = route.fullPath
  }
}, { immediate: true })

// 底部标签栏选中项：笔记详情页归属“查看笔记”，会话页归属“AI对话”
const activeTab = computed(() => {
  const name = router.currentRoute.value.name as string
  if (name === 'viewDetail') return 'view'
  if (name === 'aiSession') return 'aiReview'
  return name
})

onMounted(() => {
  cacheStore.loadAiStatus()
  checkSilentUpdate()
})

async function checkSilentUpdate() {
  const info = await checkForUpdate(false)
  if (!info) return
  updateInfo.value = info
  showUpdate.value = true
}

function handleOpenSettings() {
  router.push('/settings/base')
}

function handleTabChange(name: string | number) {
  switch (name) {
    case 'publish':
      router.push('/publish')
      break
    case 'view':
      router.push(lastViewPath.value)
      break
    case 'aiReview':
      router.push('/ai')
      break
    default:
      router.push('/publish')
  }
}
</script>

<style scoped>
#app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: var(--van-background);
  color: var(--van-text-color);
}

.main-content {
  flex: 1;
  padding: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
}

:deep(.app-nav-bar) {
  background-color: var(--van-background);
  border-bottom: 0;
}

:deep(.app-nav-bar .van-nav-bar__content) {
  max-width: 760px;
  margin: 0 auto;
  padding: 0 6px;
}

:deep(.app-nav-bar .van-nav-bar__title) {
  font-weight: 650;
  letter-spacing: 0.01em;
}

:deep(.app-nav-bar .van-nav-bar__right) {
  padding: 0 6px;
}

.nav-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--app-text);
  cursor: pointer;
  transition: background-color 0.18s var(--app-ease), transform 0.18s var(--app-ease);
}

.nav-action:hover {
  background: var(--app-surface-2);
}

.nav-action:active {
  background: var(--app-surface-3);
  transform: scale(0.94);
}

.app-tab-bar :deep(.van-tabbar) {
  background: var(--app-surface);
  box-shadow: 0 -1px 0 var(--app-border), 0 -8px 24px rgba(20, 24, 40, 0.05);
}

.app-tab-bar :deep(.van-tabbar::after) {
  display: none;
}

.app-tab-bar :deep(.van-tabbar-item) {
  font-weight: 500;
  letter-spacing: 0.01em;
  transition: color 0.18s var(--app-ease);
}

.app-tab-bar :deep(.van-tabbar-item--active) {
  font-weight: 650;
}

/* 桌面端限宽，避免移动端组件在宽屏上被拉得过长 */
@media (min-width: 768px) {
  .main-content {
    padding: 0 16px 20px;
  }

  .main-content > *:not(.ai-full) {
    width: 100%;
    max-width: var(--app-page-max);
    margin-left: auto;
    margin-right: auto;
  }

  /* 桌面端底部标签栏收成悬浮胶囊 */
  .app-tab-bar :deep(.van-tabbar) {
    left: 50%;
    right: auto;
    bottom: 18px;
    transform: translateX(-50%);
    width: min(420px, calc(100% - 48px));
    border-radius: var(--app-radius-pill);
    overflow: hidden;
    box-shadow: var(--app-shadow-md), 0 0 0 1px var(--app-border);
  }
}
</style>
