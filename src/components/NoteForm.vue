<template>
  <div class="form-card" @keydown.ctrl.s.prevent="handleSubmit" @keydown.meta.s.prevent="handleSubmit">
    <div class="form-header">{{ $t(title) }}</div>

    <van-cell-group inset class="form-fields">
      <van-field
        v-model="formData.title"
        :label="$t('notes.form.titleLabel')"
        :placeholder="$t('notes.form.titlePlaceholder')"
        label-width="4.5em"
        required
        clearable
      />

      <div class="subject-field">
        <van-field
          v-model="formData.subject"
          :label="$t('notes.form.subjectLabel')"
          :placeholder="$t('notes.form.subjectPlaceholder')"
          label-width="4.5em"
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
          <div class="preview-area">
            <MarkdownRenderer v-if="formData.content" :content="formData.content" />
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
const previewIndex = hook?.previewIndex ?? ref(0)
const showPreview = hook?.showPreview ?? ref(false)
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
  previewIndex.value = detail.index
  showPreview.value = true
  const urls = fileList.value.map(item => item.url).filter((u): u is string => !!u)
  if (urls.length) showImagePreview(urls, detail.index)
}

const clearFiles = hook?.clearFiles ?? (() => {
  fileList.value.forEach((item: UploadFile) => {
    if (item.url) URL.revokeObjectURL(item.url)
  })
  fileList.value = []
})

const closePreview = hook?.closePreview ?? (() => {
  showPreview.value = false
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
  background: var(--van-background-2);
  border-radius: 8px;
  padding: 16px 0;
}

.form-header {
  font-size: 18px;
  font-weight: 600;
  color: var(--van-text-color);
  padding: 0 16px 12px;
}

.form-fields {
  background: transparent;
}

.form-fields :deep(.van-cell-group) {
  background: transparent;
}

.form-fields :deep(.van-cell) {
  background: var(--van-background);
}

.subject-field,
.block-field {
  position: relative;
}

.suggestion-list {
  position: absolute;
  z-index: 20;
  left: 16px;
  right: 16px;
  top: 100%;
  max-height: 180px;
  overflow-y: auto;
  background: var(--van-background-2);
  border: 1px solid var(--van-border-color);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}

.suggestion-item {
  padding: 10px 12px;
  font-size: 14px;
  cursor: pointer;
}

.suggestion-item:active {
  background: var(--van-active-color);
}

.block-field {
  padding: 12px 16px;
  background: var(--van-background);
}

.block-label {
  margin-bottom: 8px;
  font-size: 14px;
  color: var(--van-text-color);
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
  background: var(--van-background-2);
  border-radius: 6px;
}

.editor-body.split .preview-area {
  width: calc(50% - 6px);
  min-width: 0;
}

.preview-area {
  padding: 12px;
  border: 1px solid var(--van-border-color);
  border-radius: 6px;
  overflow-y: auto;
  max-height: 600px;
  background: var(--van-background-2);
}

.preview-area :deep(.markdown-body) {
  background-color: transparent !important;
}

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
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
    max-height: 400px;
  }
}

@media (max-width: 480px) {
  .form-header {
    font-size: 17px;
  }
}
</style>
