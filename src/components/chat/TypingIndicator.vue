<template>
  <!-- Only show if someone is typing -->
  <div v-if="typingUsers.length > 0" class="flex items-center gap-2">

    <!-- Bouncing dots -->
    <div class="flex items-center gap-1">
      <span class="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0ms]"></span>
      <span class="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:150ms]"></span>
      <span class="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:300ms]"></span>
    </div>

    <!-- Text -->
    <span class="text-indigo-400 text-sm italic">
      {{ typingText }}
    </span>

  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  typingUsers: Array
})

// Smartly builds the text based on how many people are typing
const typingText = computed(() => {
  if (props.typingUsers.length === 1)
    return `${props.typingUsers[0]} is typing...`
  if (props.typingUsers.length === 2)
    return `${props.typingUsers[0]} and ${props.typingUsers[1]} are typing...`
  return 'Several people are typing...'
})
</script>