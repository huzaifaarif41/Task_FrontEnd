<template>
  <div class="flex flex-col" :class="message.own ? 'items-end' : 'items-start'">

    <!-- System message -->
    <div
      v-if="message.senderId === 'System'"
      class="text-xs text-slate-500 bg-[#1a1a2e] px-3 py-1 rounded-full mx-auto"
    >
      {{ message.data }}
    </div>

    <!-- Regular message -->
    <div v-else class="group flex flex-col max-w-[65%] min-w-0" :class="message.own ? 'items-end' : 'items-start'">

      <!-- Sender name -->
      <span v-if="!message.own" class="text-xs text-indigo-400 font-semibold mb-1 px-1">
        {{ message.senderId }}
      </span>

      <!-- Bubble + Actions Row -->
      <div class="flex max-w-full min-w-0 items-end gap-2" :class="message.own ? 'flex-row-reverse' : 'flex-row'">

        <!-- Bubble -->
        <div
          class="w-fit max-w-full min-w-0 px-4 py-2 rounded-2xl flex flex-col gap-1"
          :class="message.own
            ? 'bg-indigo-500 rounded-br-sm'
            : 'bg-[#252538] rounded-bl-sm'"
        >
          <!-- Deleted message -->
          <p v-if="message.isDeleted" class="text-sm italic text-white/90">
            🚫 This message was deleted
          </p>

          <!-- Normal or editing -->
          <template v-else>
            <!-- Edit mode -->
            <div v-if="isEditing" class="flex gap-2 items-center">
              <input
                v-model="editText"
                maxlength="500"
                @keyup.enter="confirmEdit"
                @keyup.escape="cancelEdit"
                class="bg-white/10 text-white text-sm px-2 py-1 rounded-lg outline-none border border-white/20 focus:border-white/40 w-[240px] max-w-full"
              />
              <button @click="confirmEdit" class="text-green-400 text-xs hover:text-green-300">✓</button>
              <button @click="cancelEdit" class="text-red-400 text-xs hover:text-red-300">✕</button>
            </div>

            <!-- Normal text -->
            <p v-else class="max-w-full whitespace-pre-wrap text-white text-sm leading-relaxed break-words [overflow-wrap:anywhere]">
              {{ message.data }}
            </p>
          </template>

          <!-- Timestamp + edited badge -->
          <div class="flex items-center gap-1 self-end">
            <span v-if="message.isEdited && !message.isDeleted" class="text-xs text-white/80 italic">
              edited
            </span>
            <span class="text-xs text-white/40">
              {{ formattedTime }}
            </span>
            <span v-if="isDm && message.own" class="text-xs text-white/40">
              {{ deliveryStatus }}
            </span>
          </div>
        </div>

        <!-- Edit/Delete actions (only on own messages, on hover) -->
        <div
          v-if="message.own && !message.isDeleted && !isEditing"
          class="hidden group-hover:flex flex-col gap-1"
        >
          <button
            @click="startEdit"
            class="text-slate-400 hover:text-indigo-400 transition-colors text-xs bg-[#1a1a2e] px-2 py-1 rounded-lg"
          >
            ✏️
          </button>
          <button
            @click="$emit('delete', message.id)"
            class="text-slate-400 hover:text-red-400 transition-colors text-xs bg-[#1a1a2e] px-2 py-1 rounded-lg"
          >
            🗑️
          </button>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  message: Object,
  isDm: { type: Boolean, default: false }
})

const emit = defineEmits(['edit', 'delete'])

// ── Edit state ─────────────────────────────────────
const isEditing = ref(false)
const editText  = ref('')

const canConfirmEdit = computed(() => {
  const text = editText.value.trim()
  return text.length > 0 && text.length <= 500
})

function startEdit() {
  editText.value  = props.message.data
  isEditing.value = true
}

function confirmEdit() {
  if (!canConfirmEdit.value) return
  emit('edit', props.message.id, editText.value.trim())
  isEditing.value = false
}

function cancelEdit() {
  isEditing.value = false
  editText.value  = ''
}

// ── Timestamp ──────────────────────────────────────
const formattedTime = computed(() => {
  return new Date(props.message.timestamp).toLocaleTimeString([], {
    hour:   '2-digit',
    minute: '2-digit'
  })
})

const deliveryStatus = computed(() => {
  if (props.message.pending) return 'Queued'
  if (props.message.seenAt) return 'Seen'
  if (props.message.deliveredAt) return 'Delivered'
  return 'Sent'
})
</script>
