<template>
  <div class="min-h-screen bg-[#0f0f1a] flex items-center justify-center">

    <!-- Card -->
    <div class="bg-[#1a1a2e] border border-[#2d2d44] rounded-2xl p-10 w-[360px] flex flex-col items-center gap-5 shadow-2xl">

      <!-- Icon + Title -->
      <div class="text-5xl">💬</div>
      <div class="text-center">
        <h1 class="text-3xl font-bold text-white">ChatApp</h1>
        <p class="text-slate-400 text-sm mt-1">Enter your name to start chatting</p>
      </div>

      <!-- Input -->
      <input
        v-model="nameInput"
        @keyup.enter="joinChat"
        type="text"
        placeholder="Your name..."
        class="w-full px-4 py-3 rounded-xl bg-[#0f0f1a] border border-[#2d2d44] text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
      />

      <!-- Button -->
      <button
        @click="joinChat"
        :disabled="!nameInput.trim()"
        class="w-full py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold transition-colors"
      >
        Join Chat →
      </button>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

// ref() is exactly like useState('') in React
const nameInput = ref('')

// defineEmits is how Vue child sends data UP to parent
// Like a callback prop in React: onJoined(name)
const emit = defineEmits(['joined'])

function joinChat() {
  if (!nameInput.value.trim()) return
  emit('joined', nameInput.value.trim()) // tells App.vue the user's name
}
</script>