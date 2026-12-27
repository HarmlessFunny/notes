<template>
    <div class="settings-ai">
        <van-cell-group inset class="ai-fields">
            <div class="block-field">
                <div class="block-label">{{ $t('settings.api.baseUrl') }}</div>
                <van-field v-model="form.baseUrl" :placeholder="$t('settings.api.baseUrlPlaceholder')" clearable
                    @focus="baseUrlFocused = true" @blur="baseUrlFocused = false" />
                <div v-if="baseUrlFocused && baseUrlSuggestions.length" class="suggestion-list">
                    <div v-for="s in baseUrlSuggestions" :key="s.value" class="suggestion-item" @mousedown.prevent="form.baseUrl = s.value">
                        <span class="base-url-label">{{ s.label }}</span>
                        <span class="base-url-value">{{ s.value }}</span>
                    </div>
                </div>
            </div>

            <div class="block-field">
                <div class="block-label">{{ $t('settings.api.apiKey') }}</div>
                <van-field v-model="form.apiKey" :type="showApiKey ? 'text' : 'password'"
                    :placeholder="$t('settings.api.apiKeyPlaceholder')" clearable>
                    <template #right-icon>
                        <van-icon :name="showApiKey ? 'closed-eye' : 'eye-o'" @click="showApiKey = !showApiKey" />
                    </template>
                </van-field>
            </div>

            <div class="block-field">
                <div class="block-label">{{ $t('settings.api.modelName') }}</div>
                <van-field v-model="form.modelName" :placeholder="$t('settings.api.modelNamePlaceholder')" clearable
                    @focus="modelFocused = true; refreshModelSuggestions(form.modelName)"
                    @blur="modelFocused = false"
                    @update:model-value="refreshModelSuggestions" />
                <div v-if="modelFocused && modelSuggestions.length" class="suggestion-list">
                    <div v-for="s in modelSuggestions" :key="s.value" class="suggestion-item" @mousedown.prevent="form.modelName = s.value">
                        {{ s.value }}
                    </div>
                </div>
            </div>

            <van-cell :title="$t('settings.api.vision')" center>
                <template #right-icon>
                    <van-switch v-model="form.visionEnabled" />
                </template>
            </van-cell>
            <van-cell :title="$t('settings.api.showThinking')" center>
                <template #right-icon>
                    <van-switch v-model="form.showThinking" />
                </template>
            </van-cell>

            <div class="reasoning-row">
                <span class="reasoning-title">{{ $t('settings.api.reasoning') }}</span>
                <van-slider v-model="reasoningLevel" :min="0" :max="6" :step="1" class="reasoning-slider" />
                <span class="reasoning-label">{{ reasoningLabel(reasoningLevel) }}</span>
            </div>

            <div class="block-field">
                <div class="block-label">{{ $t('settings.api.systemPrompt') }}</div>
                <van-field v-model="form.systemPrompt" type="textarea" class="prompt-field"
                    :autosize="{ minHeight: 100, maxHeight: 300 }"
                    :placeholder="t('settings.api.defaultPrompt', { timestamp: '{timestamp}' })" />
                <div class="prompt-hint">
                    <span>{{ $t('settings.api.promptHint', { timestamp: '{timestamp}' }) }}</span>
                </div>
            </div>
        </van-cell-group>
    </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SettingsAi' })
import { reactive, computed, ref, watch, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import type { AiConfig } from '@/types'
import { useCacheStore } from '@/stores/cache'
import axios from 'axios'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const store = useCacheStore()

interface Suggestion {
    value: string
    label: string
}

const BASE_URL_PRESETS: Suggestion[] = [
    { value: 'https://api.deepseek.com', label: 'DeepSeek' },
    { value: 'https://open.bigmodel.cn/api/paas/v4', label: 'GLM' },
    { value: 'https://api.moonshot.cn/v1', label: 'Kimi' },
    { value: 'https://api.minimaxi.com/v1', label: 'MiniMax' },
    { value: 'https://dashscope.aliyuncs.com/compatible-mode/v1', label: 'Qwen' },
    { value: 'https://api.xiaomimimo.com/v1', label: 'MiMo' },
    { value: 'https://api.openai.com/v1', label: 'OpenAI' },
    { value: 'https://api.x.ai/v1', label: 'Grok' },
    { value: 'https://openrouter.ai/api/v1', label: 'OpenRouter' },
]

const baseUrlFocused = ref(false)
const baseUrlSuggestions = computed(() => {
    const q = form.baseUrl.trim()
    return BASE_URL_PRESETS.filter(s => !q || s.value.includes(q) || s.label.includes(q))
})

const modelFocused = ref(false)
const modelCache = ref<Suggestion[]>([])
const modelSuggestions = ref<Suggestion[]>([])
const lastModelFetch = ref({ baseUrl: '', apiKey: '' })

async function refreshModelSuggestions(query = '') {
    const { baseUrl, apiKey } = form
    if (!baseUrl || !apiKey) {
        modelSuggestions.value = []
        return
    }
    if (baseUrl !== lastModelFetch.value.baseUrl || apiKey !== lastModelFetch.value.apiKey) {
        lastModelFetch.value = { baseUrl, apiKey }
        try {
            const res = await axios.get(`${baseUrl}/models`, {
                headers: { Authorization: `Bearer ${apiKey}` },
            })
            const ids: string[] = (res.data?.data ?? []).map((m: any) => m.id)
            modelCache.value = ids.map(id => ({ value: id, label: '' }))
        } catch {
            modelCache.value = []
        }
    }
    const q = query.trim()
    modelSuggestions.value = q
        ? modelCache.value.filter(s => s.value.includes(q))
        : modelCache.value
}

const showApiKey = ref(false)
const REASONING_OPTIONS = ['default', 'disabled', 'low', 'medium', 'high', 'xhigh', 'max']

function reasoningLabel(v: number) {
    const key = REASONING_OPTIONS[Math.round(v)] ?? 'default'
    if (key === 'default') return t('settings.api.reasoningDefault')
    if (key === 'disabled') return t('settings.api.reasoningDisabled')
    return key
}

const reasoningLevel = computed({
    get: () => {
        const i = REASONING_OPTIONS.indexOf(form.reasoningEffort)
        return i === -1 ? 0 : i
    },
    set: (v: number) => { form.reasoningEffort = REASONING_OPTIONS[Math.round(v)] ?? 'default' },
})

const form = reactive<AiConfig>({
    apiKey: store.aiConfig.apiKey,
    baseUrl: store.aiConfig.baseUrl,
    modelName: store.aiConfig.modelName,
    visionEnabled: store.aiConfig.visionEnabled,
    systemPrompt: store.aiConfig.systemPrompt ?? '',
    reasoningEffort: store.aiConfig.reasoningEffort ?? 'default',
    showThinking: store.aiConfig.showThinking ?? true,
})

const dirty = ref(false)
let saveTimer: ReturnType<typeof setTimeout> | null = null

// 修改即自动保存（写入 store + localStorage），防抖避免每次按键都写
watch(form, () => {
    dirty.value = true
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
        store.updateAiConfig({ ...form })
    }, 500)
}, { deep: true })

// 离开设置路由前：先落盘防抖中的修改，再静默测试连接刷新 AI 可用状态
onBeforeRouteLeave(async () => {
    if (saveTimer) {
        clearTimeout(saveTimer)
        saveTimer = null
        store.updateAiConfig({ ...form })
    }
    if (!dirty.value) return
    const ok = await store.testAiConfig(store.aiConfig)
    store.aiAvailable = ok
    store.visionEnabled = form.visionEnabled
})

// 兜底：直接关闭窗口前确保已保存
function handleBeforeUnload() {
    store.updateAiConfig({ ...form })
}
window.addEventListener('beforeunload', handleBeforeUnload)

onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload)
})
</script>

<style scoped>
.settings-ai {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.ai-fields {
    margin: 0;
    padding: 0;
    background: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius-lg);
    box-shadow: var(--app-shadow-sm);
    overflow: visible;
}

.ai-fields :deep(.van-cell) {
    padding: 12px 16px;
    background: transparent;
}

.ai-fields :deep(.van-cell::after) {
    display: none;
}

.ai-fields > :not(:first-child) {
    border-top: 1px solid var(--app-border);
}

.block-field {
    position: relative;
    padding: 12px 16px;
    background: transparent;
}

.block-field :deep(.van-field) {
    padding: 2px 0;
    background: transparent;
}

.block-field :deep(.van-field::after) {
    display: none;
}

.block-label {
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--app-text-2);
}

.prompt-field :deep(.van-field__body) {
    padding: 10px 12px;
    background: var(--app-surface-2);
    border-radius: var(--app-radius-md);
}

.prompt-field :deep(.van-field__control) {
    line-height: 1.7;
}

.suggestion-list {
    position: absolute;
    z-index: 30;
    left: 16px;
    right: 16px;
    top: calc(100% - 2px);
    max-height: 200px;
    overflow-y: auto;
    padding: 4px;
    background: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius-md);
    box-shadow: var(--app-shadow-md);
}

.suggestion-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 9px 10px;
    border-radius: 8px;
    font-size: 13px;
    color: var(--app-text);
    cursor: pointer;
}

.suggestion-item:active {
    background: var(--app-surface-2);
}

.reasoning-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    background: transparent;
}

.reasoning-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--app-text);
    flex-shrink: 0;
}

.reasoning-slider {
    flex: 1;
}

.reasoning-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--app-primary);
    white-space: nowrap;
    min-width: 56px;
    text-align: right;
}

.base-url-label {
    flex-shrink: 0;
}

.base-url-value {
    font-size: 12px;
    color: var(--app-text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    direction: rtl;
    text-align: left;
}

.prompt-hint {
    font-size: 12px;
    color: var(--app-text-3);
    line-height: 1.5;
    margin-top: 6px;
}

@media (max-width: 480px) {
    .block-field {
        padding: 11px 14px;
    }

    .ai-fields :deep(.van-cell) {
        padding: 11px 14px;
    }

    .suggestion-list {
        left: 14px;
        right: 14px;
    }

    .reasoning-row {
        padding: 12px 14px;
    }
}
</style>
