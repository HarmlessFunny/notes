<template>
    <div class="settings-base">
        <van-cell-group inset class="settings-group">
            <van-cell :title="$t('settings.language')" :value="localeLabel" is-link @click="openPicker('locale')" />
            <van-cell :title="$t('settings.colorMode')" :value="themeLabel" is-link @click="openPicker('theme')" />
            <van-cell :title="checkingUpdate ? $t('update.checking') : $t('update.check')" is-link @click="handleCheckUpdate">
                <template v-if="checkingUpdate" #right-icon>
                    <van-loading size="16" />
                </template>
            </van-cell>
        </van-cell-group>
        <div class="current-version">{{ $t('update.currentVersion', { version: currentVersion }) }}</div>

        <van-popup v-model:show="showPicker" position="bottom" round>
            <van-picker :title="pickerTitle" :columns="pickerColumns" :model-value="pickerValue"
                @confirm="onPickerConfirm" @cancel="showPicker = false" />
        </van-popup>

        <UpdateDialog v-model="showUpdate" :info="updateInfo" cancel-text="common.cancel" />
    </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SettingsBase' })
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { version as currentVersion } from '../../../package.json'
import { useCacheStore } from '@/stores/cache'
import { checkForUpdate, type UpdateInfo } from '@/utils/update'
import UpdateDialog from '@/components/UpdateDialog.vue'

const { t } = useI18n()
const store = useCacheStore()

const checkingUpdate = ref(false)
const showUpdate = ref(false)
const updateInfo = ref<UpdateInfo | null>(null)

const localeOptions = computed(() => [
    { text: t('settings.languageSystem'), value: 'system' },
    { text: t('settings.languageZh'), value: 'zh-CN' },
    { text: t('settings.languageEn'), value: 'en-US' },
])
const themeOptions = computed(() => [
    { text: t('settings.modeSystem'), value: 'system' },
    { text: t('settings.modeLight'), value: 'light' },
    { text: t('settings.modeDark'), value: 'dark' },
])

const localeLabel = computed(() => localeOptions.value.find(o => o.value === store.localeSetting)?.text ?? '')
const themeLabel = computed(() => themeOptions.value.find(o => o.value === store.themeMode)?.text ?? '')

type PickerKind = 'locale' | 'theme' | null
const pickerKind = ref<PickerKind>(null)
const showPicker = computed({
    get: () => pickerKind.value !== null,
    set: (v: boolean) => { if (!v) pickerKind.value = null },
})
const pickerColumns = computed(() => pickerKind.value === 'locale' ? localeOptions.value : themeOptions.value)
const pickerTitle = computed(() => pickerKind.value === 'locale' ? t('settings.language') : t('settings.colorMode'))
const pickerValue = computed(() => [pickerKind.value === 'locale' ? store.localeSetting : store.themeMode])

function openPicker(kind: Exclude<PickerKind, null>) {
    pickerKind.value = kind
}

function onPickerConfirm({ selectedValues }: { selectedValues: string[] }) {
    const value = selectedValues[0]
    if (pickerKind.value === 'locale' && value) {
        store.localeSetting = value as typeof store.localeSetting
    } else if (pickerKind.value === 'theme' && value) {
        store.themeMode = value as typeof store.themeMode
    }
    pickerKind.value = null
}

async function handleCheckUpdate() {
    checkingUpdate.value = true
    try {
        const info = await checkForUpdate(true)
        if (info) {
            updateInfo.value = info
            showUpdate.value = true
        }
    } finally {
        checkingUpdate.value = false
    }
}
</script>

<style scoped>
.settings-base {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.settings-group {
    margin: 0;
    background: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius-lg);
    box-shadow: var(--app-shadow-sm);
    overflow: hidden;
}

.settings-group :deep(.van-cell) {
    padding: 15px 16px;
    background: transparent;
}

.settings-group :deep(.van-cell::after) {
    right: 16px;
    left: 16px;
    border-color: var(--app-border);
}

.settings-group :deep(.van-cell__right-icon) {
    color: var(--app-text-3);
}

.settings-group :deep(.van-loading) {
    color: var(--app-text-3);
}

.current-version {
    margin-top: 4px;
    font-size: 12px;
    letter-spacing: 0.02em;
    color: var(--app-text-3);
    text-align: center;
}
</style>
