<template>
    <div v-if="note" class="container">
        <template v-if="!showEditForm">
            <div class="header-section">
                <div class="title-row">
                    <van-button class="back-btn" icon="arrow-left" plain round size="small"
                        :aria-label="$t('common.back')" @click="router.back()" />
                    <div class="title-block">
                        <div class="breadcrumb">{{ note.subject }}</div>
                        <h1 class="note-title">{{ note.title }}</h1>
                    </div>
                </div>
                <div class="buttons">
                    <van-button size="small" plain icon="down" class="action-btn" :loading="exportLoading"
                        :disabled="exportLoading" @click="handleExportZip">
                        {{ $t('notes.view.exportNote') }}
                    </van-button>
                    <van-button size="small" type="primary" icon="edit" class="action-btn" @click="showEditForm = true">
                        {{ $t('notes.view.editNote') }}
                    </van-button>
                    <van-button size="small" plain icon="delete-o" class="action-btn danger" @click="deleteCurrentNote">
                        {{ $t('notes.view.deleteNote') }}
                    </van-button>
                </div>
            </div>
            <div>
                <MarkdownRenderer v-if="note.content" class="page-content" :content="note.content" />
            </div>
            <div v-if="note.imgs.length > 0" class="image-container" ref="imagesRef">
                <div v-for="(img, index) in note.imgs" :key="img" class="image-item" :style="itemStyles[index]">
                    <van-image :src="`${baseUrl}/uploads/images/${img}`" alt="Note Image" @click="openPreview(index)" @load="onImageLoaded(index, $event)" />
                </div>
            </div>
        </template>
        <NoteForm v-else title="notes.form.editFormTitle" submit-button-text="notes.view.saveChanges" show-cancel-button :loading="editSubmitting" :initial-data="{
            title: note!.title,
            subject: note!.subject,
            content: note!.content,
        }" :initial-images="note!.imgs" @submit="handleEditSubmit" @cancel="showEditForm = false" />
    </div>
    <div v-else class="container">
        <van-empty :description="$t('notes.view.notFound')" />
    </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'NoteDetail' })
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showImagePreview } from 'vant'
import 'vant/es/image-preview/style'
import NoteForm from '@/components/NoteForm.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import { useNoteDetail } from '@/hooks/useNoteDetail'
import { useWaterfallLayout } from '@/hooks/useWaterfallLayout'
import { exportNoteToZip } from '@/utils/export'

const router = useRouter()
const route = useRoute()

// 图片基础路径（生产环境指向 Axum）
const baseUrl = (window as any).__API_BASE__ || ''

const {
    note,
    showPreview,
    previewIndex,
    showEditForm,
    editSubmitting,
    getNote,
    handleEditSubmit,
    deleteCurrentNote,
} = useNoteDetail()

const exportLoading = ref(false)
const imagesRef = ref<HTMLElement | null>(null)

const imagesList = computed(() => note.value?.imgs ?? [])
const previewUrls = computed(() => imagesList.value.map(item => `${baseUrl}/uploads/images/${item}`))

const { itemStyles, onImageLoaded, resetLayout } = useWaterfallLayout(imagesRef, imagesList)

function openPreview(index: number) {
    previewIndex.value = index
    showPreview.value = true
}

watch(showPreview, (visible) => {
    if (visible && previewUrls.value.length > 0) {
        showImagePreview({
            images: previewUrls.value,
            startPosition: previewIndex.value,
            closeOnClickOverlay: true,
        })
    }
    showPreview.value = false
})

// 根据路由参数拉取笔记
watch(() => route.params.title, async (newTitle) => {
    if (newTitle) {
        resetLayout()
        await getNote(newTitle as string)
    }
}, { immediate: true })

async function handleExportZip() {
    if (!note.value) return
    exportLoading.value = true
    try {
        await exportNoteToZip(note.value.title)
    } finally {
        exportLoading.value = false
    }
}
</script>

<style scoped>
.container {
    padding: 12px 14px 28px;
    font-family: var(--app-font);
    line-height: 1.75;
    color: var(--app-text);
}

.header-section {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-bottom: 16px;
}

.title-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 4px 0 0;
}

.back-btn {
    flex-shrink: 0;
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 50%;
    background: var(--app-surface);
    border-color: var(--app-border);
    color: var(--app-text);
    box-shadow: var(--app-shadow-sm);
}

.title-block {
    flex: 1;
    min-width: 0;
}

.breadcrumb {
    margin-bottom: 4px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: var(--app-primary);
}

.note-title {
    margin: 0;
    font-size: 23px;
    line-height: 1.3;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--app-text);
    word-break: break-word;
}

.buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.action-btn {
    flex: 1;
    min-width: 96px;
    height: 38px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
}

.action-btn.danger {
    color: var(--app-danger);
    background: transparent;
    border-color: transparent;
}

.page-content {
    font-size: 16px;
    line-height: 1.8;
    color: var(--app-text);
    margin-bottom: 18px;
    padding: 18px 16px;
    background-color: var(--app-surface);
    border: 1px solid var(--app-border);
    border-radius: var(--app-radius-lg);
    box-shadow: var(--app-shadow-sm);
    word-break: break-word;
}

.image-container {
    position: relative;
    margin-top: 18px;
    min-height: 80px;
}

.image-item {
    overflow: hidden;
    border-radius: 16px;
    cursor: zoom-in;
    transition: box-shadow 0.25s var(--app-ease);
    box-shadow: var(--app-shadow-sm);
    background-color: var(--app-surface-2);
}

.image-item :deep(.van-image) {
    width: 100%;
    height: auto;
    display: block;
}

.image-item :deep(.van-image__img) {
    width: 100% !important;
    height: auto !important;
    object-fit: contain !important;
}

@media (max-width: 480px) {
    .container {
        padding: 10px 12px 24px;
    }

    .note-title {
        font-size: 21px;
    }

    .page-content {
        font-size: 15.5px;
        padding: 14px;
        border-radius: 16px;
    }

    .action-btn {
        min-width: 84px;
    }
}
</style>
