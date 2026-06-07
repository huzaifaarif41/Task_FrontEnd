<template>
  <div
    v-if="reconnecting"
    class="bg-yellow-500/20 border-b border-yellow-500/30 px-6 py-2 flex items-center gap-2"
  >
    <!-- Spinner -->
    <div class="w-3 h-3 rounded-full border-2 border-yellow-400 border-t-transparent animate-spin">
    </div>
    <span class="text-yellow-400 text-sm font-medium">
      Connection lost. Reconnecting...
    </span>
  </div>
</template>

<script setup>
defineProps({
  reconnecting: Boolean
})
</script>