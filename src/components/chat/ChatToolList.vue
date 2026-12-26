<template>
    <div class="tool-list">
        <div v-for="tool in tools" :key="`${tool.round}-${tool.name}`" class="tool-card" :class="{ failed: !tool.success }">
            <van-icon name="cluster-o" size="13" />
            <span class="tool-name">{{ toolNames[tool.name] ?? tool.name }}</span>
            <span class="tool-args" :title="JSON.stringify(tool.arguments)">{{ formatArgs(tool) }}</span>
            <span v-if="!tool.success || !isMutationTool(tool.name)" class="tool-summary">{{ tool.summary }}</span>
            <span class="tool-status" :class="tool.success ? 'ok' : 'bad'">{{ tool.success ? '✓' : '✗' }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useChatTools } from '@/composables/useChatTools'
import type { ToolCallInfo } from '@/utils/stream'

defineProps<{
    tools: ToolCallInfo[]
}>()

const { toolNames, isMutationTool, formatArgs } = useChatTools()
</script>

<style scoped>
.tool-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.tool-card {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    background: var(--van-active-color);
    border: 1px solid var(--van-border-color);
    border-radius: 6px;
    padding: 4px 8px;
    color: var(--van-text-color-2);
}

.tool-card.failed {
    border-color: var(--app-danger-border);
    background: var(--app-danger-soft);
}

.tool-name {
    font-weight: 600;
    color: var(--van-text-color);
    flex-shrink: 0;
}

.tool-args {
    font-family: monospace;
    color: var(--van-text-color-2);
    word-break: break-all;
}

.tool-summary {
    word-break: break-all;
    flex: 1;
    min-width: 0;
}

.tool-status {
    flex-shrink: 0;
    margin-left: auto;
    font-weight: 600;
}

.tool-status.ok {
    color: var(--van-success-color);
}

.tool-status.bad {
    color: var(--van-danger-color);
}
</style>
