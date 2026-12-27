<template>
  <div class="container">
    <NoteForm ref="noteFormRef" title="notes.form.publishFormTitle" submit-button-text="notes.form.publishSubmit" :use-publish-note="publishNoteHook"
      @submit="handleFormSubmit" />
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PublishNote' })
import { ref } from 'vue'
import NoteForm from '@/components/NoteForm.vue'
import type { NoteFormData, UploadFile } from '@/types'
import { usePublishNote } from '@/hooks/usePublishNote'

const publishNoteHook = usePublishNote()
const noteFormRef = ref<InstanceType<typeof NoteForm> | null>(null)

const handleFormSubmit = async (_formData: NoteFormData, _fileList: UploadFile[]) => {
  const success = await publishNoteHook.submitForm()
  if (success && noteFormRef.value) {
    noteFormRef.value.resetForm?.()
    noteFormRef.value.clearFiles?.()
  }
}
</script>

<style scoped>
.container {
  padding: 10px 14px 24px;
  font-family: var(--app-font);
}

@media (max-width: 480px) {
  .container {
    padding: 8px 12px 20px;
  }
}
</style>
