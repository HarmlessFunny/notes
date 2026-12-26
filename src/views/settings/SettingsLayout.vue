<template>
    <div class="container">
        <div class="settings-card">
            <van-tabs :model-value="route.path" @change="handleTabChange">
                <van-tab name="/settings/base" :title="$t('settings.tabBasic')" />
                <van-tab name="/settings/ai" :title="$t('settings.tabAi')" />
            </van-tabs>
            <router-view />
        </div>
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
    padding: 12px 10px;
    font-family: var(--van-base-font);
    line-height: 1.8;
    color: var(--van-text-color);
}

.settings-card {
    background-color: var(--van-background-2);
    border: 1px solid var(--van-border-color);
    border-radius: 8px;
    overflow: hidden;
}

@media (max-width: 768px) {
    .container {
        padding: 12px 8px;
    }
}
</style>
