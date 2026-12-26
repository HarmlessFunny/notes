<template>
  <div class="container">
    <div class="notes-card">
      <div class="card-header">
        <span class="card-title">{{ humanDate }}</span>
        <div class="date-actions">
          <van-button size="small" type="primary" plain @click="showDatePicker = true">
            {{ $t('notes.pickDate') }}
          </van-button>
          <van-button v-if="selectedDate !== null" size="small" icon="cross" @click="handleDateChange(null)" />
        </div>
      </div>

      <van-search v-model="searchQuery" ref="searchInputRef" :placeholder="$t('notes.searchPlaceholder')" shape="round" clearable class="search-input" />

      <div class="notes-toolbar">
        <div class="toolbar-actions">
          <van-button size="small" type="success" icon="upgrade" @click="handleImport">{{ $t('notes.import') }}</van-button>
          <template v-if="selectedDate === null && checkedNotes.length > 0">
            <van-button size="small" type="warning" icon="down" :loading="exportLoading" :disabled="exportLoading" @click="handleExportChecked">
              {{ $t('notes.export') }}
            </van-button>
            <van-button size="small" type="danger" icon="delete-o" @click="deleteChecked">{{ $t('notes.delete') }}</van-button>
          </template>
        </div>
      </div>

      <!-- 搜索无结果提示 -->
      <van-empty v-if="searchQuery && displayNotes.length === 0" :description="$t('notes.noMatch')" />
      <van-empty v-else-if="displayNotes.length === 0" :description="$t('notes.empty')" />

      <van-collapse v-model="openSubjects" v-if="displayNotes.length > 0">
        <van-collapse-item v-for="subject in filteredSubjects" :title="subject" :key="subject" :name="subject">
          <template #title>
            <div class="collapse-title">
              <van-checkbox v-if="selectedDate === null" :model-value="isSubjectChecked(subject)"
                :indeterminate="isSubjectIndeterminate(subject)" @change="handleSubjectCheck(subject, $event)"
                @click.stop />
              <span class="collapse-title-text">{{ subject }}</span>
            </div>
          </template>
          <template v-for="note in displayNotes" :key="note.title">
            <div v-if="note.subject === subject" class="note-item" @click="seeDetail(note.title)">
              <van-checkbox v-if="selectedDate === null" :model-value="checkedNotes.includes(note.title)"
                @change="handleNoteCheck(note.title, $event)" @click.stop />
              <span class="note-link">{{ note.title }}</span>
            </div>
          </template>
        </van-collapse-item>
      </van-collapse>
    </div>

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
  filteredSubjects,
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
  padding: 12px 10px;
  font-family: var(--van-base-font);
}

.notes-card {
  background: var(--van-background-2);
  border-radius: 8px;
  padding: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 8px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--van-text-color);
}

.date-actions {
  display: flex;
  gap: 6px;
  align-items: center;
}

.search-input {
  padding: 12px 0 8px;
}

.notes-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  width: 100%;
}

.collapse-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.collapse-title-text {
  flex: 1;
  cursor: pointer;
}

.note-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.note-item:hover {
  background-color: var(--van-active-color);
}

.note-link {
  color: var(--van-text-color);
  font-size: 15px;
  margin-left: 8px;
  transition: color 0.2s;
}

.note-item:hover .note-link {
  color: var(--van-primary-color);
}

@media (max-width: 480px) {
  .container {
    padding: 10px 8px;
  }

  .card-title {
    font-size: 17px;
  }
}
</style>
