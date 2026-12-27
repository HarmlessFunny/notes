<template>
    <div class="container">
        <van-tabs class="settings-tabs" :active="route.path" @change="handleTabChange">
            <van-tab name="/settings/base" :title="$t('settings.tabBasic')" />
            <van-tab name="/settings/ai" :title="$t('settings.tabAi')" />
        </van-tabs>
        <router-view />
    </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SettingsLayout' })
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

function handleTabChange(name: string | number) {
    const target = String(name)
    if (target && target !== route.path) {
        router.replace(target)
    }
}
</script>

<style scoped>
.container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 10px 14px 28px;
    font-family: var(--app-font);
    color: var(--app-text);
}

.settings-tabs :deep(.van-tabs__wrap) {
    height: 44px;
    border-radius: var(--app-radius-md);
    overflow: hidden;
}

.settings-tabs :deep(.van-tabs__nav--line) {
    box-sizing: border-box;
    height: 44px;
    padding: 4px;
    background: var(--app-surface-2);
    border-radius: var(--app-radius-md);
}

.settings-tabs :deep(.van-tabs__line) {
    display: none;
}

.settings-tabs :deep(.van-tab) {
    height: 36px;
    padding: 0 8px;
    border-radius: 10px;
    color: var(--app-text-2);
    font-size: 14px;
    font-weight: 500;
    transition: background-color 0.18s var(--app-ease), color 0.18s var(--app-ease),
        box-shadow 0.18s var(--app-ease);
}

.settings-tabs :deep(.van-tab--active) {
    background: var(--app-surface);
    color: var(--app-text);
    font-weight: 600;
    box-shadow: var(--app-shadow-sm);
}

@media (max-width: 480px) {
    .container {
        padding: 8px 12px 24px;
    }
}
</style>
