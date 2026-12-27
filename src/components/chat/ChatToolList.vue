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
    gap: 6px;
}

.tool-card {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 12px;
    background: var(--app-surface-2);
    border: 1px solid var(--app-border);
    border-radius: 10px;
    padding: 6px 10px;
    color: var(--app-text-2);
}

.tool-card.failed {
    border-color: var(--app-danger-border);
    background: var(--app-danger-soft);
}

.tool-name {
    font-weight: 600;
    color: var(--app-text);
    flex-shrink: 0;
}

.tool-args {
    flex: 1 1 60px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--app-font-mono);
    font-size: 11px;
    color: var(--app-text-3);
}

.tool-summary {
    flex: 0 0 auto;
    white-space: nowrap;
}

.tool-status {
    flex-shrink: 0;
    margin-left: auto;
    font-weight: 600;
}

.tool-status.ok {
    color: var(--app-success);
}

.tool-status.bad {
    color: var(--app-danger);
}
</style>
