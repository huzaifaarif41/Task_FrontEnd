<template>
  <div class="flex-1 min-w-0 min-h-0 flex flex-col">

    <!-- Header -->
<div class="shrink-0 px-6 py-4 border-b border-[#2d2d44] flex items-center justify-between">
  <div class="flex min-w-0 items-center gap-2">
    <div
      class="w-2 h-2 rounded-full transition-colors"
      :class="headerOnline ? 'bg-green-400 shadow shadow-green-400' : 'bg-slate-500'"
    ></div>
    <span class="text-white font-semibold text-sm min-w-0 truncate">
      {{ headerTitle }}
    </span>
    <div v-if="!isDm" class="relative group flex-shrink-0">
      <button
        type="button"
        class="flex h-5 w-5 items-center justify-center rounded-full border border-[#3b3b5a] bg-[#24243a] text-[11px] font-bold text-indigo-200 transition-colors hover:border-indigo-400 hover:text-white"
        title="Group members"
      >
        i
      </button>
      <div
        class="pointer-events-none absolute left-1/2 top-7 z-20 hidden w-56 -translate-x-1/2 rounded-lg border border-[#3b3b5a] bg-[#10101b] p-3 shadow-2xl group-hover:block"
      >
        <p class="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Members
        </p>
        <div v-if="roomMembers.length > 0" class="flex max-h-40 flex-col gap-1 overflow-y-auto pr-1 member-popover-scrollbar">
          <span
            v-for="member in roomMembers"
            :key="member"
            class="truncate rounded-md bg-white/5 px-2 py-1 text-xs text-slate-200"
          >
            {{ member }}
          </span>
        </div>
        <p v-else class="text-xs text-slate-500">
          No members loaded yet.
        </p>
      </div>
    </div>
    <span class="text-slate-500 text-xs">
      {{ headerStatusText }}
    </span>
  </div>
  <div class="flex items-center gap-3">
    <TypingIndicator :typingUsers="typingUsers" />
    <button
      v-if="isDm"
      @click="$emit('clearChat')"
      class="text-xs text-slate-400 hover:text-red-400 transition-colors"
    >
      Clear
    </button>
    <button
      v-else
      @click="$emit('leaveRoom')"
      class="text-xs text-slate-400 hover:text-red-400 transition-colors"
    >
      Leave
    </button>
  </div>
</div>

    <!-- Error Toast -->
    <div
      v-if="error"
      class="shrink-0 bg-red-900/50 text-red-300 text-sm px-6 py-3 border-b border-red-800 flex items-center gap-2"
    >
      ⚠️ {{ error }}
    </div>

    <!-- Messages Area -->
    <div
      ref="messagesEl"
      class="chat-scrollbar flex-1 min-h-0 overflow-x-hidden overflow-y-auto px-6 py-4 flex flex-col gap-3"
    >
      <!-- Empty state -->
      <div
        v-if="messages.length === 0"
        class="m-auto flex flex-col items-center gap-2"
      >
        <div class="text-4xl">💬</div>
        <p class="text-slate-500 text-sm">No messages yet. Say hello!</p>
      </div>

      <!-- Messages -->
      <MessageBubble
        v-for="msg in messages"
        :key="msg.id"
        :message="msg"
        :isDm="isDm"
        @edit="(id, text) => $emit('edit', id, text)"
        @delete="(id) => $emit('delete', id)"
      />
    </div>

    <!-- Input Area -->
    <div class="shrink-0">
      <MessageInput
        :connected="connected"
        @send="(text) => $emit('send', text)"
        @typing="$emit('typing')"
      />
    </div>

  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import MessageBubble from './MessageBubble.vue'
import TypingIndicator from './TypingIndicator.vue'
import MessageInput from './MessageInput.vue'

const props = defineProps({
  username:    String,
  messages:    Array,
  typingUsers: Array,
  connected:   Boolean,
  error:       String,
  isDm:        { type: Boolean, default: false },
  dmUser:      { type: String, default: '' },
  dmUserOnline:{ type: Boolean, default: false },
  roomName:    { type: String, default: '' },
  roomMembers: { type: Array, default: () => [] }
})

defineEmits(['send', 'typing', 'edit', 'delete', 'clearChat', 'leaveRoom'])

const messagesEl = ref(null)

const headerOnline = computed(() =>
  props.isDm ? props.dmUserOnline : props.connected
)

const headerStatusText = computed(() => {
  if (props.isDm)
    return props.dmUserOnline ? 'online' : 'offline'

  return props.connected ? 'connected' : 'connecting...'
})

const headerTitle = computed(() => {
  if (props.isDm)
    return `@${props.dmUser}`

  return props.roomName ? `# ${props.roomName}` : 'Room'
})

// Auto scroll to bottom on new message
watch(() => props.messages, async () => {
  await nextTick()
  if (messagesEl.value)
    messagesEl.value.scrollTop = messagesEl.value.scrollHeight
}, { deep: true })
</script>

<style scoped>
.chat-scrollbar {
  scrollbar-color: #5b5cf6 #141425;
  scrollbar-width: thin;
}

.chat-scrollbar::-webkit-scrollbar {
  width: 10px;
}

.chat-scrollbar::-webkit-scrollbar-track {
  background: #141425;
  border-left: 1px solid #2d2d44;
}

.chat-scrollbar::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #6b63ff, #4f46e5);
  border: 2px solid #141425;
  border-radius: 999px;
}

.chat-scrollbar::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, #7c73ff, #5b5cf6);
}

.chat-scrollbar::-webkit-scrollbar-corner {
  background: #141425;
}

.member-popover-scrollbar {
  scrollbar-color: #5b5cf6 #141425;
  scrollbar-width: thin;
}

.member-popover-scrollbar::-webkit-scrollbar {
  width: 8px;
}

.member-popover-scrollbar::-webkit-scrollbar-track {
  background: #141425;
}

.member-popover-scrollbar::-webkit-scrollbar-thumb {
  background: #5b5cf6;
  border: 2px solid #141425;
  border-radius: 999px;
}
</style>
