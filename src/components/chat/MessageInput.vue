<template>
  <div class="px-6 py-4 border-t border-[#2d2d44] flex flex-col gap-2">

    <!-- Input Row -->
    <div class="flex gap-3">
      <input
        v-model="inputText"
        @keyup.enter="send"
        @input="$emit('typing')"
        type="text"
        placeholder="Type a message..."
        maxlength="500"
        class="flex-1 px-4 py-3 rounded-xl bg-[#0f0f1a] border border-[#2d2d44] text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
      />
      <button
        @click="send"
        :disabled="!inputText.trim()"
        class="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors"
      >
        {{ connected ? 'Send' : 'Queue' }}
      </button>
    </div>

    <!-- Character Counter -->
    <div class="flex justify-end">
      <span
        class="text-xs transition-colors"
        :class="inputText.length > 450
          ? 'text-red-400'
          : inputText.length > 300
            ? 'text-yellow-400'
            : 'text-slate-600'"
      >
        {{ inputText.length }} / 500
      </span>
    </div>

  </div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  connected: Boolean
})

const emit = defineEmits(['send', 'typing'])

const inputText = ref('')

function send() {
  if (!inputText.value.trim()) return
  emit('send', inputText.value.trim())
  inputText.value = ''
}
</script>
