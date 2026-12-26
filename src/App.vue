<template>
  <van-config-provider :theme="cacheStore.isDark ? 'dark' : 'light'">
  <div id="app">
    <!-- 顶部导航栏 -->
    <van-nav-bar fixed placeholder safe-area-inset-top :title="$t(pageTitle)">
      <template #right>
        <van-icon name="setting-o" size="20" :aria-label="$t('nav.settings')" @click="handleOpenSettings" />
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
    <van-tabbar :model-value="activeTab" fixed placeholder safe-area-inset-bottom @change="handleTabChange">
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
  overflow: hidden;
  background-color: var(--van-background);
}

.main-content {
  flex: 1;
  padding: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
}

:deep(.van-nav-bar) {
  background-color: var(--van-background-2);
}

:deep(.van-tabbar) {
  background-color: var(--van-background-2);
}

/* 桌面端限宽，避免移动端组件在宽屏上被拉得过长 */
@media (min-width: 900px) {
  .main-content > *:not(.ai-full) {
    max-width: 860px;
    width: 100%;
    margin-left: auto;
    margin-right: auto;
  }
}
</style>
