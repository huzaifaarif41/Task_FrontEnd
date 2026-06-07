<template>
  <div class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#1a1a2e] transition-colors cursor-default">

    <!-- Avatar -->
    <div
      class="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
      :style="{ background: avatarColor }"
    >
      {{ name[0].toUpperCase() }}
    </div>

    <!-- Name + status -->
    <div class="flex flex-col">
      <span class="text-sm text-slate-200">{{ name }}</span>
      <span
        class="text-xs"
        :class="isOnline ? 'text-green-400' : 'text-slate-500'"
      >
        {{ isOnline ? 'online' : 'offline' }}
      </span>
    </div>

    <!-- Status dot -->
    <div
      class="ml-auto w-2 h-2 rounded-full"
      :class="isOnline
        ? 'bg-green-400 shadow shadow-green-400'
        : 'bg-slate-600'"
    ></div>

  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name:     String,
  isOnline: { type: Boolean, default: false },
  isYou:    { type: Boolean, default: false }
})

const avatarColor = computed(() => {
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']
  let hash = 0
  for (let c of props.name) hash = c.charCodeAt(0) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
})
</script>