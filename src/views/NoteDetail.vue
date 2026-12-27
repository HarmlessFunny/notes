<template>
    <div v-if="note" class="container">
        <template v-if="!showEditForm">
            <div class="header-section">
                <div class="title-row">
                    <van-button size="small" plain type="primary" icon="arrow-left" class="back-button" @click="router.back()">
                        {{ $t('common.back') }}
                    </van-button>
                    <div class="breadcrumb">{{ note.subject }} / {{ note.title }}</div>
                </div>
                <div class="buttons">
                    <van-button size="small" type="warning" icon="down" :loading="exportLoading" :disabled="exportLoading" @click="handleExportZip">
                        {{ $t('notes.view.exportNote') }}
                    </van-button>
                    <van-button size="small" type="primary" icon="edit" @click="showEditForm = true">
                        {{ $t('notes.view.editNote') }}
                    </van-button>
                    <van-button size="small" type="danger" icon="delete-o" @click="deleteCurrentNote">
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
    padding: 20px 14px;
    font-family: var(--van-base-font);
    line-height: 1.8;
    color: var(--van-text-color);
}

.header-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 20px;
}

.title-row {
    display: flex;
    align-items: center;
    padding-bottom: 12px;
    border-bottom: 2px solid var(--van-primary-color);
    gap: 12px;
}

.breadcrumb {
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--van-text-color);
    word-break: break-all;
}

.buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.buttons :deep(.van-button) {
    flex: 1;
    min-width: 100px;
}

.page-content {
    font-size: 1.05rem;
    color: var(--van-text-color);
    margin-bottom: 30px;
    padding: 16px;
    background-color: var(--van-background-2);
    border: 1px solid var(--van-border-color);
    border-radius: 8px;
    word-break: break-word;
}

.image-container {
    position: relative;
    margin-top: 24px;
    min-height: 100px;
}

.image-item {
    overflow: hidden;
    border-radius: 8px;
    cursor: zoom-in;
    transition: all 0.3s ease;
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    background-color: var(--van-background-3);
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
        padding: 12px 10px;
    }

    .breadcrumb {
        font-size: 1.1rem;
    }

    .page-content {
        font-size: 0.95rem;
        padding: 14px;
    }

    .buttons :deep(.van-button) {
        font-size: 12px;
        min-width: 90px;
    }
}
</style>
