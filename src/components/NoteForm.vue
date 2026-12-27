<template>
  <div class="form-card" @keydown.ctrl.s.prevent="handleSubmit" @keydown.meta.s.prevent="handleSubmit">
    <div class="form-header">{{ $t(title) }}</div>

    <van-cell-group inset class="form-fields">
      <van-field
        v-model="formData.title"
        :label="$t('notes.form.titleLabel')"
        label-align="top"
        :placeholder="$t('notes.form.titlePlaceholder')"
        required
        clearable
      />

      <div class="subject-field">
        <van-field
          v-model="formData.subject"
          :label="$t('notes.form.subjectLabel')"
          label-align="top"
          :placeholder="$t('notes.form.subjectPlaceholder')"
          required
          clearable
          @focus="subjectFocused = true"
          @blur="subjectFocused = false"
        />
        <div v-if="subjectFocused && subjectSuggestions.length" class="suggestion-list">
          <div v-for="s in subjectSuggestions" :key="s" class="suggestion-item" @mousedown.prevent="selectSubject(s)">
            {{ s }}
          </div>
        </div>
      </div>

      <div class="block-field">
        <div class="block-label">{{ $t('notes.form.contentLabel') }}</div>
        <div class="editor-body split">
          <van-field
            v-model="formData.content"
            type="textarea"
            :placeholder="$t('notes.form.contentPlaceholder')"
            :autosize="{ minHeight: 200, maxHeight: 400 }"
            maxlength="50000"
            show-word-limit
            class="editor-input"
          />
          <div v-if="formData.content" class="preview-area">
            <MarkdownRenderer :content="formData.content" />
          </div>
        </div>
      </div>

      <div class="block-field">
        <div class="block-label">{{ $t('notes.form.imagesLabel') }}</div>
        <van-uploader
          :model-value="uploaderFiles"
          multiple
          accept="image/*"
          :preview-full-image="false"
          @update:model-value="onUploaderUpdate"
          @delete="onUploaderDelete"
          @click-preview="onUploaderPreview"
        />
      </div>
    </van-cell-group>

    <div class="form-actions">
      <van-button type="primary" block :disabled="!canSubmit" :loading="submitting" icon="link-o" @click="handleSubmit">
        {{ $t(submitButtonText) }}
      </van-button>
      <van-button v-if="showCancelButton" block @click="handleCancel">{{ $t('common.cancel') }}</van-button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'NoteForm' })
import { onMounted, watch, computed, ref } from 'vue'
import { showImagePreview } from 'vant'
import 'vant/es/image-preview/style'
import type { NoteFormData, UploadFile } from '@/types'
import { useNotesStore } from '@/stores/notes'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'

const notesStore = useNotesStore()
const subjectsList = computed(() => notesStore.subjectsList)
const subjectFocused = ref(false)
const subjectSuggestions = computed(() => {
  const q = formData.value.subject.trim()
  return subjectsList.value.filter(s => !q || s.includes(q)).slice(0, 20)
})

function selectSubject(subject: string) {
  formData.value.subject = subject
  subjectFocused.value = false
}

interface Props {
  title?: string
  submitButtonText?: string
  showCancelButton?: boolean
  initialData?: Partial<NoteFormData>
  initialImages?: string[]
  loading?: boolean
  // 外部传入的 hook，用于共享状态
  usePublishNote?: ReturnType<typeof import('@/hooks/usePublishNote').usePublishNote> | null
}

interface Emits {
  (e: 'submit', formData: NoteFormData, fileList: UploadFile[]): void
  (e: 'cancel'): void
}

const props = withDefaults(defineProps<Props>(), {
  title: 'notes.form.publishFormTitle',
  submitButtonText: 'notes.form.publishSubmit',
  showCancelButton: false,
  loading: false,
  usePublishNote: null
})

const emit = defineEmits<Emits>()

// 使用外部 hook 或创建内部 hook
const hook = props.usePublishNote

// 表单数据
const formData = hook?.formData ?? ref<NoteFormData>({
  title: '',
  subject: '',
  content: ''
})

const canSubmit = hook?.canSubmit ?? computed(() => {
  const hasTitle = !!formData.value.title.trim()
  const hasSubject = !!formData.value.subject.trim()
  return hasTitle && hasSubject
})

const fileList = hook?.fileList ?? ref<UploadFile[]>([])
const submitting = hook?.submitting ?? ref(false)

const uploaderFiles = computed(() => fileList.value.map(item => ({
  url: item.url,
  objectUrl: item.url,
  file: item.raw,
  isImage: true,
  status: 'done' as const,
})))

function onUploaderUpdate(items: { url?: string; objectUrl?: string; file?: File }[]) {
  // 删除由 @delete 处理，这里只处理新增
  if (items.length <= fileList.value.length) return
  const next = [...fileList.value]
  for (let i = next.length; i < items.length; i++) {
    const item = items[i]!
    const raw = item.file
    const url = item.objectUrl || item.url || (raw ? URL.createObjectURL(raw) : undefined)
    next.push({
      uid: Date.now() + i,
      name: raw?.name || `image-${i}.png`,
      status: 'success',
      url,
      raw,
    })
  }
  fileList.value = next
}

function onUploaderDelete(_item: unknown, detail: { index: number }) {
  const removed = fileList.value[detail.index]
  if (removed?.raw && removed.url) URL.revokeObjectURL(removed.url)
  fileList.value = fileList.value.filter((_, i) => i !== detail.index)
}

function onUploaderPreview(_item: unknown, detail: { index: number }) {
  const urls = fileList.value.map(item => item.url).filter((u): u is string => !!u)
  if (urls.length) showImagePreview(urls, detail.index)
}

const clearFiles = hook?.clearFiles ?? (() => {
  fileList.value.forEach((item: UploadFile) => {
    if (item.url) URL.revokeObjectURL(item.url)
  })
  fileList.value = []
})

const resetForm = hook?.resetForm ?? (() => {
  formData.value = { title: '', subject: '', content: '' }
})

const initForm = () => {
  if (props.initialData) {
    Object.assign(formData.value, props.initialData)
  }
  if (props.initialImages) {
    clearFiles()
    props.initialImages.forEach((img: string) => {
      fileList.value.push({
        uid: Date.now() + Math.floor(Math.random() * 10000),
        name: img,
        url: `${(window as any).__API_BASE__ || ''}/uploads/images/${img}`,
        status: 'success'
      })
    })
  }
}

const handleSubmit = () => {
  if (!canSubmit.value) return
  emit('submit', formData.value, fileList.value)
}

const handleCancel = () => {
  emit('cancel')
  resetForm()
  clearFiles()
}

onMounted(() => {
  initForm()
})

watch(() => [props.initialData, props.initialImages], () => initForm(), { deep: true })

defineExpose({ resetForm, clearFiles })
</script>

<style scoped>
.form-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 6px 0 28px;
  background: transparent;
  border-radius: 0;
}

.form-header {
  padding: 2px 4px 0;
  font-size: 22px;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--app-text);
}

.form-fields {
  margin: 0;
  padding: 0;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  box-shadow: var(--app-shadow-sm);
  overflow: visible;
}

.form-fields :deep(.van-cell) {
  background: transparent;
  padding: 14px 16px;
}

.form-fields :deep(.van-cell::after) {
  right: 16px;
  left: 16px;
  border-color: var(--app-border);
}

.form-fields :deep(.van-field__label--top) {
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--app-text-2);
}

.form-fields :deep(.van-field__control) {
  font-size: 15px;
  line-height: 1.65;
  color: var(--app-text);
}

.form-fields :deep(.van-field__control::placeholder) {
  color: var(--app-text-3);
}

.subject-field,
.block-field {
  position: relative;
}

.suggestion-list {
  position: absolute;
  z-index: 30;
  left: 16px;
  right: 16px;
  top: calc(100% - 6px);
  max-height: 200px;
  overflow-y: auto;
  padding: 4px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  box-shadow: var(--app-shadow-md);
}

.suggestion-item {
  padding: 9px 10px;
  border-radius: 8px;
  font-size: 14px;
  color: var(--app-text);
  cursor: pointer;
  transition: background-color 0.15s var(--app-ease);
}

.suggestion-item:active {
  background: var(--app-surface-2);
}

.block-field {
  padding: 14px 16px;
  background: transparent;
}

.block-label {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--app-text-2);
}

.editor-body.split {
  display: flex;
  gap: 12px;
  min-height: 200px;
  width: 100%;
}

.editor-body.split .editor-input {
  width: calc(50% - 6px);
  min-width: 0;
  padding: 4px 10px 2px;
  background: var(--app-surface-2);
  border-radius: var(--app-radius-md);
}

.editor-input :deep(.van-field__control) {
  line-height: 1.75;
}

.editor-input :deep(.van-field__word-limit) {
  margin-top: 2px;
  color: var(--app-text-3);
  font-size: 11px;
}

.editor-body.split .preview-area {
  width: calc(50% - 6px);
  min-width: 0;
  max-height: 460px;
  padding: 14px;
  overflow-y: auto;
  background: var(--app-surface-2);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}

.preview-area {
  padding: 14px;
}

.preview-area :deep(.markdown-body) {
  background-color: transparent !important;
  font-size: 14px;
  line-height: 1.7;
}

.block-field :deep(.van-uploader__upload) {
  margin: 0 8px 8px 0;
  background: var(--app-surface-2);
  border: 1px dashed var(--app-border-strong);
  border-radius: var(--app-radius-md);
}

.block-field :deep(.van-uploader__preview-image) {
  overflow: hidden;
  border-radius: var(--app-radius-md);
}

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 2px 0 0;
}

.form-actions :deep(.van-button) {
  height: 46px;
  border-radius: 14px;
  font-size: 15px;
  font-weight: 600;
}

.form-actions :deep(.van-button--default) {
  background: transparent;
  border-color: transparent;
  color: var(--app-text-2);
}

@media (max-width: 768px) {
  .editor-body.split {
    flex-direction: column;
  }

  .editor-body.split .editor-input,
  .editor-body.split .preview-area {
    width: 100%;
  }

  .editor-body.split .preview-area {
    max-height: 320px;
  }
}

@media (max-width: 480px) {
  .form-header {
    font-size: 20px;
  }

  .form-fields :deep(.van-cell) {
    padding: 13px 14px;
  }

  .block-field {
    padding: 13px 14px;
  }

  .suggestion-list {
    left: 14px;
    right: 14px;
  }
}
</style>
