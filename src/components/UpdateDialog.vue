<template>
  <van-popup v-model:show="visible" round :close-on-click-overlay="false" class="update-popup">
    <div class="update-content">
      <h3 class="update-title">{{ $t('update.found') }}</h3>
      <p class="update-tip">{{ $t('update.body', { version: info?.latestVersion }) }}</p>
      <div class="update-actions">
        <van-button block class="cancel-btn" @click="visible = false">{{ $t(cancelText) }}</van-button>
        <van-button block plain type="primary" @click="openMirror">{{ $t('update.mirror') }}</van-button>
        <van-button block type="primary" @click="openDownload">{{ $t('update.download') }}</van-button>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
defineOptions({ name: 'UpdateDialog' })
import { computed } from 'vue'
import type { UpdateInfo } from '@/utils/update'
import { openDownloadUrl } from '@/utils/update'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    info: UpdateInfo | null
    cancelText?: string
  }>(),
  { cancelText: 'update.later' }
)
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
})

function openDownload() {
  if (!props.info) return
  visible.value = false
  openDownloadUrl(props.info.downloadUrl)
}

function openMirror() {
  if (!props.info) return
  visible.value = false
  openDownloadUrl(props.info.mirrorUrl)
}
</script>

<style scoped>
.update-popup {
  width: min(360px, 88vw);
  border-radius: var(--app-radius-xl);
  overflow: hidden;
  background: var(--app-surface);
}

.update-content {
  padding: 26px 22px 22px;
}

.update-title {
  margin: 0 0 10px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
  text-align: center;
  color: var(--app-text);
}

.update-tip {
  margin: 0 0 22px;
  font-size: 14px;
  line-height: 1.7;
  text-align: center;
  color: var(--app-text-2);
}

.update-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.update-actions :deep(.van-button) {
  height: 46px;
  border-radius: 14px;
  font-size: 15px;
  font-weight: 600;
}

.update-actions :deep(.cancel-btn) {
  background: transparent;
  border-color: transparent;
  color: var(--app-text-3);
}
</style>
