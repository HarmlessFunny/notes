<template>
    <div class="container ai-full">
        <div v-if="!configured" class="unconfigured-hint">
            <van-icon name="chat-o" size="48" color="var(--van-text-color-3)" />
            <h3>{{ $t('ai.unconfiguredTitle') }}</h3>
            <p>{{ $t('ai.unconfiguredHintPrefix') }} <van-icon name="setting-o" /> {{ $t('ai.unconfiguredHintSuffix') }}</p>
        </div>
        <template v-else>
            <div class="chat-layout">
                <!-- 桌面端会话侧栏 -->
                <aside v-if="ready && !narrow" class="session-sidebar" :class="{ collapsed: !sidebarOpen }">
                    <div v-if="sidebarOpen" class="sidebar-inner">
                        <SessionList :sessions="sessions" :active-id="activeSessionId" :disabled="sending"
                            @switch="handleSwitchSession" @create="handleCreateSession" @rename="handleRenameSession"
                            @delete="handleDeleteSession" />
                        <div class="sidebar-collapse-btn" @click="sidebarOpen = false">
                            <van-icon name="arrow-left" size="14" />
                        </div>
                    </div>
                    <div v-else class="sidebar-expand" @click="sidebarOpen = true">
                        <van-icon name="arrow" size="16" />
                    </div>
                </aside>

                <div class="chat-main">
                    <div class="chat-header">
                        <template v-if="narrow">
                            <van-button class="header-btn" icon="chat-o" plain :disabled="!ready"
                                @click="drawerVisible = true" />
                        </template>
                        <span class="current-session-title">{{ currentSessionTitle }}</span>
                        <van-button v-if="narrow" class="header-btn" icon="plus" plain :disabled="!ready || sending"
                            :title="$t('ai.session.newChat')" @click="handleCreateSession" />
                    </div>

                    <div ref="messageListRef" class="message-list">
                        <template v-for="(message, index) in chatMessages" :key="message.id ?? index">
                            <ChatMessageItem v-if="message.role !== 'system'" :message="message" :index="index"
                                :sending="sending" :show-thinking="showThinking"
                                :streaming="index === chatMessages.length - 1 && sending"
                                :auto-expand="index === chatMessages.length - 1 && sending"
                                @truncate="truncateMessages" @retry="retryMessage" />
                        </template>
                    </div>

                    <div ref="inputAreaRef" class="input-area">
                        <div v-if="selectedImages.length" class="image-preview-list">
                            <div v-for="(img, idx) in selectedImages" :key="idx" class="image-preview-item">
                                <van-image :src="img.preview" class="image-preview-thumb" fit="cover"
                                    @click="showImagePreview([img.preview])" />
                                <van-icon name="cross" class="remove-image-btn" @click="removeImage(idx)" />
                            </div>
                        </div>
                        <div class="input-row">
                            <van-button v-if="visionEnabled" icon="photo-o" round :disabled="sending || uploading" @click="triggerUpload" />
                            <input v-if="visionEnabled" ref="fileInputRef" type="file" multiple accept="image/*" class="hidden-input" @change="onFileChange" />
                            <van-field v-model="inputMessage" type="textarea" :autosize="{ maxHeight: 150 }"
                                class="message-input" :placeholder="inputPlaceholder" @keydown="onInputKeydown" />
                            <van-button v-if="sending" class="stop-btn" icon="stop-circle" round :title="$t('ai.stop')"
                                @click="stopGenerating" />
                            <van-button type="primary" class="send-btn" :icon="narrow ? 'tosend' : ''" :loading="sending"
                                :disabled="(!inputMessage.trim() && !selectedImages.length) || sending || uploading"
                                @click="sendMessage">
                                {{ uploading ? $t('ai.uploading') : $t('ai.send') }}
                            </van-button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 移动端会话抽屉 -->
            <van-popup v-model:show="drawerVisible" position="left" :style="{ width: 'min(300px, 80vw)', height: '100%' }">
                <div class="drawer-header">
                    <span>{{ $t('ai.session.sessions') }}</span>
                    <van-icon name="cross" size="18" @click="drawerVisible = false" />
                </div>
                <SessionList :sessions="sessions" :active-id="activeSessionId" :disabled="sending"
                    @create="handleCreateSession" @switch="handleDrawerSwitch" @rename="handleRenameSession"
                    @delete="handleDeleteSession" />
            </van-popup>
        </template>
    </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'AIReview' })
import { ref, computed, watch, nextTick, onMounted, onUnmounted, onActivated } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showImagePreview } from 'vant'
import 'vant/es/image-preview/style'
import { toast } from '@/utils/feedback'
import SessionList from '@/components/SessionList.vue'
import ChatMessageItem from '@/components/chat/ChatMessageItem.vue'
import { useAutoScroll } from '@/composables/useAutoScroll'
import { useAIReview, isDraftId } from '@/hooks/useAIReview'
import { useCacheStore } from '@/stores/cache'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const route = useRoute()
const router = useRouter()
const sessionId = computed(() => route.params.sessionId as string | undefined)

const store = useCacheStore()
const visionEnabled = computed(() => store.visionEnabled)
const configured = computed(() => !!store.aiConfig.apiKey && !!store.aiConfig.baseUrl && !!store.aiConfig.modelName)
const showThinking = computed(() => store.aiConfig.showThinking)

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches
const inputPlaceholder = computed(() => isCoarsePointer
    ? t('ai.inputPlaceholderMobile')
    : t('ai.inputPlaceholderDesktop'))

const narrowMediaQuery = window.matchMedia('(max-width: 768px)')
const narrow = ref(narrowMediaQuery.matches)
function onNarrowChange() {
    narrow.value = narrowMediaQuery.matches
}

const drawerVisible = ref(false)
const sidebarOpen = ref(true)

const {
    sessions,
    activeSessionId,
    chatMessages,
    inputMessage,
    sending,
    selectedImages,
    uploading,
    ready,
    ensureReady,
    switchSession,
    createDraftSession,
    deleteSession,
    renameSession,
    sendMessage,
    stopGenerating,
    truncateMessages,
    retryMessage,
    addImages,
    removeImage,
} = useAIReview()

const currentSessionTitle = computed(() => {
    const s = sessions.value.find(x => x.id === activeSessionId.value)
    return s?.title || t('ai.session.defaultTitle')
})

function handleCreateSession() {
    if (chatMessages.value.length === 0) {
        toast.info(t('ai.session.alreadyNew'))
        return
    }
    createDraftSession()
    if (drawerVisible.value) drawerVisible.value = false
    router.replace('/ai')
    nextTick().then(() => scrollToBottom())
}

function handleSwitchSession(id: string) {
    if (sending.value) {
        toast.info(t('ai.session.switchBusy'))
        return
    }
    router.push(`/ai/${id}`)
}

async function handleRenameSession(id: string, title: string) {
    const ok = await renameSession(id, title)
    if (ok) toast.success(t('ai.session.renameSuccess'))
}

async function handleDeleteSession(id: string) {
    const ok = await deleteSession(id)
    if (ok) {
        toast.success(t('ai.session.deleteSuccess'))
        if (activeSessionId.value) {
            router.replace(`/ai/${activeSessionId.value}`)
        }
    }
}

function handleDrawerSwitch(id: string) {
    if (sending.value) {
        toast.info(t('ai.session.switchBusy'))
        return
    }
    drawerVisible.value = false
    router.push(`/ai/${id}`)
}

function onInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !isCoarsePointer) {
        e.preventDefault()
        sendMessage()
    }
}

const fileInputRef = ref<HTMLInputElement>()
const messageListRef = ref<HTMLDivElement>()
const inputAreaRef = ref<HTMLDivElement>()
const { scrollToBottom, scrollToBottomIfNear, requestScroll } = useAutoScroll(messageListRef)
let resizeObserver: ResizeObserver | null = null

function triggerUpload() {
    fileInputRef.value?.click()
}

function onFileChange(e: Event) {
    const input = e.target as HTMLInputElement
    if (input.files?.length) {
        addImages(input.files)
        input.value = ''
    }
}

onMounted(() => {
    store.loadAiStatus()
    narrowMediaQuery.addEventListener('change', onNarrowChange)
    if (inputAreaRef.value) {
        resizeObserver = new ResizeObserver(scrollToBottomIfNear)
        resizeObserver.observe(inputAreaRef.value)
    }
})
onUnmounted(() => {
    resizeObserver?.disconnect()
    narrowMediaQuery.removeEventListener('change', onNarrowChange)
})

async function syncToRoute() {
    if (!route.path.startsWith('/ai')) return
    await ensureReady()
    const id = sessionId.value
    if (!id) {
        // 裸 /ai：跳转到当前/上次会话，草稿不写入路由
        if (activeSessionId.value && !isDraftId(activeSessionId.value)) {
            await switchSession(activeSessionId.value)
            router.replace(`/ai/${activeSessionId.value}`)
        }
        return
    }
    // /ai/:id 不存在（会话被删/过期）：跳转到第一个会话，没有则建草稿
    if (!sessions.value.some(s => s.id === id)) {
        if (sessions.value.length > 0) {
            const first = sessions.value[0]!.id
            await switchSession(first)
            router.replace(`/ai/${first}`)
        } else {
            createDraftSession()
            router.replace('/ai')
        }
        return
    }
    await switchSession(id)
}

watch(sessionId, syncToRoute)

async function handleActivated() {
    await syncToRoute()
    await nextTick()
    scrollToBottom(true)
    // markdown 异步解析撑高内容后再定位一次
    window.setTimeout(() => scrollToBottom(), 400)
}
onActivated(handleActivated)

watch(chatMessages, () => {
    requestScroll(sending.value)
}, { deep: true })
</script>

<style scoped>
.container {
    margin: 0;
    padding: 0;
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    font-family: var(--app-font);
    overflow: hidden;
    min-height: 0;
}

.chat-layout {
    flex: 1;
    display: flex;
    min-height: 0;
}

.session-sidebar {
    width: 250px;
    flex-shrink: 0;
    background: var(--app-surface);
    border-right: 1px solid var(--app-border);
    transition: width 0.22s var(--app-ease);
    overflow: hidden;
}

.session-sidebar.collapsed {
    width: 36px;
}

.sidebar-inner {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    position: relative;
}

.sidebar-collapse-btn {
    position: absolute;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
    width: 20px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--app-text-3);
    border-radius: 6px 0 0 6px;
    transition: color 0.15s, background-color 0.15s;
}

.sidebar-collapse-btn:hover {
    color: var(--app-primary);
    background: var(--app-surface-2);
}

.sidebar-expand {
    width: 36px;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--app-text-3);
    transition: color 0.15s, background-color 0.15s;
}

.sidebar-expand:hover {
    color: var(--app-primary);
    background: var(--app-surface-2);
}

.chat-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
}

.chat-header {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 48px;
    padding: 0 12px;
    box-sizing: border-box;
    border-bottom: 0;
    background: transparent;
    flex-shrink: 0;
}

.current-session-title {
    font-size: 15px;
    font-weight: 650;
    line-height: 1;
    letter-spacing: -0.01em;
    color: var(--app-text);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    flex: 1;
    min-width: 0;
}

.header-btn {
    height: 32px;
    padding: 0 10px;
    border-radius: var(--app-radius-pill);
    background: var(--app-surface);
    border-color: var(--app-border);
    color: var(--app-text-2);
    box-shadow: var(--app-shadow-sm);
    flex-shrink: 0;
}

.unconfigured-hint {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 32px;
    text-align: center;
    color: var(--app-text-3);
}

.unconfigured-hint h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 650;
    color: var(--app-text);
}

.unconfigured-hint p {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--app-text-2);
    display: flex;
    align-items: center;
    gap: 4px;
}

.unconfigured-hint p .van-icon {
    color: var(--app-primary);
}

.message-list {
    flex: 1;
    overflow-y: auto;
    padding: 18px 14px 10px;
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.input-area {
    padding: 10px 12px 12px;
    flex-shrink: 0;
    background: var(--app-bg);
    border-top: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.input-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
}

.image-preview-list {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}

.image-preview-item {
    position: relative;
    width: 60px;
    height: 60px;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid var(--app-border);
    flex-shrink: 0;
}

.image-preview-thumb {
    width: 100%;
    height: 100%;
}

.remove-image-btn {
    position: absolute;
    top: 3px;
    right: 3px;
    font-size: 11px;
    color: white;
    background: rgba(0, 0, 0, 0.55);
    border-radius: 50%;
    padding: 3px;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
}

.message-input {
    flex: 1;
    padding: 0;
    background: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: 20px;
    box-shadow: var(--app-shadow-sm);
}

.message-input :deep(.van-field__body) {
    padding: 9px 14px;
}

.message-input :deep(.van-field__control) {
    font-size: 15px;
    line-height: 1.5;
}

.send-btn {
    flex-shrink: 0;
    height: 40px;
    min-width: 64px;
    padding: 0 16px;
    border-radius: 20px;
    font-weight: 600;
}

.stop-btn {
    flex-shrink: 0;
    height: 40px;
    width: 40px;
    padding: 0;
    border-radius: 50%;
    background: var(--app-surface);
    border-color: var(--app-border);
    color: var(--app-text-2);
    box-shadow: var(--app-shadow-sm);
}

.input-row :deep(.van-button--default) {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    padding: 0;
    border-radius: 50%;
    background: var(--app-surface);
    border-color: var(--app-border);
    color: var(--app-text-2);
    box-shadow: var(--app-shadow-sm);
}

.hidden-input {
    display: none;
}

.drawer-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    font-size: 15px;
    font-weight: 650;
    color: var(--app-text);
    border-bottom: 1px solid var(--app-border);
    background: var(--app-surface);
}

@media (max-width: 480px) {
    .message-list {
        padding: 14px 12px 8px;
        gap: 16px;
    }

    .input-area {
        padding: 8px 10px 10px;
    }

    .send-btn {
        font-size: 13px;
        padding: 0 12px;
    }
}
</style>
