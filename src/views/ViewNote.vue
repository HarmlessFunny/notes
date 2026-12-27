<template>
  <div class="container">
    <div class="page-header">
      <h1 class="card-title">{{ humanDate }}</h1>
      <div class="date-actions">
        <van-button size="small" plain icon="calendar-o" class="date-btn" @click="showDatePicker = true">
          {{ $t('notes.pickDate') }}
        </van-button>
        <van-button v-if="selectedDate !== null" size="small" plain icon="cross" class="date-clear-btn"
          :aria-label="$t('common.cancel')" @click="handleDateChange(null)" />
      </div>
    </div>

    <van-search v-model="searchQuery" ref="searchInputRef" :placeholder="$t('notes.searchPlaceholder')" shape="round"
      clearable class="search-input" />

    <div class="notes-toolbar">
      <div class="toolbar-actions">
        <van-button size="small" plain icon="upgrade" class="tool-btn" @click="handleImport">{{ $t('notes.import') }}</van-button>
        <template v-if="selectedDate === null && checkedNotes.length > 0">
          <van-button size="small" plain icon="down" class="tool-btn" :loading="exportLoading" :disabled="exportLoading"
            @click="handleExportChecked">
            {{ $t('notes.export') }}
          </van-button>
          <van-button size="small" plain icon="delete-o" class="tool-btn danger" @click="deleteChecked">{{ $t('notes.delete') }}</van-button>
        </template>
      </div>
    </div>

    <!-- 搜索无结果 / 空列表提示 -->
    <van-empty v-if="displayNotes.length === 0" class="empty-state"
      :description="searchQuery ? $t('notes.noMatch') : $t('notes.empty')" />

    <van-collapse v-else v-model="openSubjects" class="subject-list">
      <van-collapse-item v-for="group in groupedNotes" :key="group.subject" :name="group.subject" class="subject-card">
        <template #title>
          <div class="collapse-title">
            <van-checkbox v-if="selectedDate === null" :model-value="isSubjectChecked(group.subject)"
              :indeterminate="isSubjectIndeterminate(group.subject)" @change="handleSubjectCheck(group.subject, $event)"
              @click.stop />
            <span class="collapse-title-text">{{ group.subject }}</span>
            <span class="collapse-count">{{ group.notes.length }}</span>
          </div>
        </template>
        <div class="subject-notes">
          <div v-for="note in group.notes" :key="note.title" class="note-item" @click="seeDetail(note.title)">
            <van-checkbox v-if="selectedDate === null" :model-value="checkedNotes.includes(note.title)"
              @change="handleNoteCheck(note.title, $event)" @click.stop />
            <span class="note-link">{{ note.title }}</span>
            <van-icon name="arrow" class="note-arrow" />
          </div>
        </div>
      </van-collapse-item>
    </van-collapse>

    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker v-model="pickerDate" :title="$t('notes.pickDate')" @confirm="onDateConfirm" @cancel="showDatePicker = false" />
    </van-popup>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'ViewNote' })
import { useViewNote } from '@/hooks/useViewNote'
import { useCacheStore } from '@/stores/cache'
import { useNotesStore } from '@/stores/notes'
import type { LightNote } from '@/types'
import { storeToRefs } from 'pinia'
import { onMounted, onUnmounted, ref, computed, watch } from 'vue'
import { exportNotesToZip } from '@/utils/export'
import { importNotesFromZip } from '@/utils/import'

const cacheStore = useCacheStore()
const notesStore = useNotesStore()
const { openSubjects, checkedNotes } = storeToRefs(cacheStore)

const {
  searchQuery,
  displayNotes,
  selectedDate,
  humanDate,
  handleDateChange,
  seeDetail,
  isSubjectChecked,
  isSubjectIndeterminate,
  handleSubjectCheck,
  handleNoteCheck,
  deleteChecked
} = useViewNote()

const groupedNotes = computed(() => {
  const groups = new Map<string, LightNote[]>()
  for (const note of displayNotes.value) {
    if (!note.subject) continue
    const list = groups.get(note.subject)
    if (list) list.push(note)
    else groups.set(note.subject, [note])
  }
  return Array.from(groups, ([subject, notes]) => ({ subject, notes }))
})

const searchInputRef = ref<{ focus: () => void } | null>(null)
const exportLoading = ref(false)
const showDatePicker = ref(false)

function toPickerDate(ts: number | null): string[] {
  const d = ts === null ? new Date() : new Date(ts)
  return [String(d.getFullYear()), String(d.getMonth() + 1), String(d.getDate())]
}

const pickerDate = ref<string[]>(toPickerDate(selectedDate.value))
watch(selectedDate, (val) => { pickerDate.value = toPickerDate(val) })

function onDateConfirm({ selectedValues }: { selectedValues: string[] }) {
  const [y, m, d] = selectedValues.map(Number)
  if (y && m && d) {
    handleDateChange(new Date(y, m - 1, d).getTime())
  }
  showDatePicker.value = false
}

async function handleImport() {
  const ok = await importNotesFromZip()
  if (ok) {
    await notesStore.flashAllNotes()
  }
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
    e.preventDefault()
    searchInputRef.value?.focus()
  }
}

async function handleExportChecked() {
  exportLoading.value = true
  try {
    await exportNotesToZip([...checkedNotes.value])
  } finally {
    exportLoading.value = false
  }
}

onMounted(() => document.addEventListener('keydown', handleGlobalKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleGlobalKeydown))
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 10px 14px 28px;
  font-family: var(--app-font);
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 2px 2px;
}

.card-title {
  margin: 0;
  font-size: 24px;
  line-height: 1.25;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--app-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.date-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.date-btn,
.date-clear-btn,
.tool-btn {
  border-radius: var(--app-radius-pill);
  background: var(--app-surface);
  border-color: var(--app-border);
  color: var(--app-text-2);
  box-shadow: var(--app-shadow-sm);
}

.date-clear-btn {
  width: 32px;
  padding: 0;
}

.tool-btn.danger {
  color: var(--app-danger);
}

.search-input {
  padding: 0;
  background: transparent;
}

.search-input :deep(.van-search__content) {
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  box-shadow: var(--app-shadow-sm);
}

.search-input :deep(.van-field) {
  background: transparent;
  padding: 0;
}

.notes-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  width: 100%;
}

.subject-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: transparent;
}

.subject-card {
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  box-shadow: var(--app-shadow-sm);
  overflow: hidden;
}

.subject-card :deep(.van-cell) {
  background: transparent;
}

.subject-card :deep(.van-collapse-item__title) {
  padding: 12px 12px 12px 14px;
}

.subject-card :deep(.van-collapse-item__title::after) {
  display: none;
}

.subject-card :deep(.van-collapse-item__content) {
  padding: 0 6px 8px;
  background: transparent;
}

.collapse-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.collapse-title-text {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--app-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.collapse-count {
  flex-shrink: 0;
  min-width: 22px;
  padding: 1px 7px;
  border-radius: var(--app-radius-pill);
  background: var(--app-surface-2);
  color: var(--app-text-3);
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.subject-notes {
  display: flex;
  flex-direction: column;
}

.note-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 0.15s var(--app-ease);
}

.note-item:active {
  background: var(--app-surface-2);
}

@media (hover: hover) {
  .note-item:hover {
    background: var(--app-surface-2);
  }
}

.note-link {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--app-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-arrow {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--app-text-3);
  opacity: 0.5;
}

.empty-state {
  padding: 56px 0 24px;
}

@media (max-width: 480px) {
  .container {
    padding: 8px 12px 24px;
  }

  .card-title {
    font-size: 22px;
  }
}
</style>
