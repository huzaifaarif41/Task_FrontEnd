<template>
  <aside class="w-[220px] bg-[#13131f] border-r border-[#2d2d44] flex flex-col">
    <div class="p-4 border-b border-[#2d2d44] flex flex-col gap-2">
      <span class="text-white font-bold text-lg">ChatApp</span>
      <span class="text-xs text-white bg-indigo-500 px-2 py-1 rounded-full max-w-full truncate">
        {{ username }}
      </span>
    </div>

    <div
      v-if="joinRequests.length > 0"
      class="mx-2 my-2 bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-3 flex flex-col gap-2"
    >
      <p class="text-xs text-indigo-400 font-semibold uppercase tracking-widest">
        Join Requests
      </p>

      <div
        v-for="req in joinRequests"
        :key="`${req.roomId}-${req.username}`"
        class="flex flex-col gap-2 bg-[#0f0f1a] rounded-lg p-2"
      >
        <p class="text-xs text-slate-300 min-w-0">
          <span class="text-white font-semibold break-words">{{ req.username }}</span>
          wants to join
          <span class="text-indigo-400 break-words">#{{ req.roomName }}</span>
        </p>
        <div class="flex gap-2">
          <button
            @click="emit('acceptJoin', req.roomId, req.username)"
            class="flex-1 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 text-xs rounded-lg transition-colors font-semibold"
          >
            Accept
          </button>
          <button
            @click="emit('rejectJoin', req.roomId, req.username)"
            class="flex-1 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs rounded-lg transition-colors font-semibold"
          >
            Reject
          </button>
        </div>
      </div>
    </div>

    <div class="flex flex-col">
      <div class="px-4 pt-4 pb-2 flex items-center justify-between">
        <p class="text-xs text-slate-500 uppercase tracking-widest">Rooms</p>
        <button
          @click="showCreateRoom = !showCreateRoom"
          class="text-slate-400 hover:text-indigo-400 transition-colors font-bold text-lg"
          title="Create room"
        >
          +
        </button>
      </div>

      <div v-if="showCreateRoom" class="px-3 pb-2 flex flex-col gap-2">
        <input
          v-model="newRoomName"
          @keyup.enter="submitCreateRoom"
          @keyup.escape="showCreateRoom = false"
          type="text"
          placeholder="Room name..."
          maxlength="30"
          class="px-3 py-2 rounded-lg bg-[#0f0f1a] border border-[#2d2d44] text-white text-sm placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
        />
        <div class="flex gap-2">
          <button
            @click="submitCreateRoom"
            class="flex-1 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Create
          </button>
          <button
            @click="showCreateRoom = false"
            class="flex-1 py-1.5 bg-[#0f0f1a] text-slate-400 text-xs rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>

      <div class="sidebar-scrollbar max-h-44 overflow-y-auto pb-1">
        <div
          v-for="room in rooms"
          :key="room.id"
          @click="$emit('switchRoom', room.id)"
          class="flex items-center gap-2 px-4 py-2 cursor-pointer transition-colors rounded-lg mx-2"
          :class="!activeDmUser && currentRoomId === room.id
            ? 'bg-indigo-500/20 text-indigo-400'
            : 'text-slate-400 hover:bg-[#1a1a2e] hover:text-white'"
        >
          <div
            class="w-1.5 h-1.5 rounded-full flex-shrink-0"
            :class="!activeDmUser && currentRoomId === room.id ? 'bg-indigo-400' : 'bg-slate-600'"
          ></div>
          <span class="text-sm font-medium flex-1 min-w-0 truncate">
            # {{ room.name }}
          </span>
          <span
            v-if="unreadRoomCounts[room.id]"
            class="min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center"
          >
            {{ unreadRoomCounts[room.id] }}
          </span>
        </div>

        <p v-if="rooms.length === 0" class="px-4 text-slate-600 text-sm">
          Create your first room
        </p>
      </div>

      <div
        v-if="currentRoom && currentRoom.adminUsername === username"
        class="mx-2 mt-2 p-3 rounded-xl bg-[#0f0f1a] border border-[#2d2d44] flex flex-col gap-2"
      >
        <p class="text-xs text-slate-500 uppercase tracking-widest">Add User</p>
        <select
          v-model="selectedUser"
          class="px-2 py-2 rounded-lg bg-[#13131f] border border-[#2d2d44] text-slate-200 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">Choose user...</option>
          <option
            v-for="user in addableUsers"
            :key="user.username"
            :value="user.username"
          >
            {{ user.username }}
          </option>
        </select>
        <button
          @click="submitAddUser"
          :disabled="!selectedUser"
          class="py-1.5 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors"
        >
          Add
        </button>
      </div>
    </div>

    <div class="border-t border-[#2d2d44] my-3"></div>

    <div class="sidebar-scrollbar flex flex-col flex-1 overflow-y-auto">
      <div class="px-4 pb-2 flex items-center justify-between">
        <p class="text-xs text-slate-500 uppercase tracking-widest">
          Direct Messages
        </p>
        <button
          @click="showNewMessage = !showNewMessage"
          class="text-slate-400 hover:text-indigo-400 transition-colors font-bold text-base"
          title="New message"
        >
          +
        </button>
      </div>

      <div v-if="showNewMessage" class="px-3 pb-3 relative">
        <input
          v-model="userSearch"
          type="text"
          placeholder="Search users..."
          class="w-full px-3 py-2 rounded-lg bg-[#0f0f1a] border border-[#2d2d44] text-white text-sm placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
        />
        <div
          v-if="filteredUsers.length > 0"
          class="mt-2 rounded-xl border border-[#2d2d44] bg-[#0f0f1a] overflow-hidden"
        >
          <button
            v-for="user in filteredUsers"
            :key="user.username"
            @click="openSearchedUser(user.username)"
            class="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-[#1a1a2e] transition-colors truncate"
          >
            {{ user.username }}
          </button>
        </div>
      </div>

      <div
        v-for="user in allUsers.filter(u => u.username !== username)"
        :key="user.username"
        @click="$emit('openDm', user.username)"
        class="flex items-center gap-3 px-3 py-2 mx-1 rounded-xl cursor-pointer transition-colors"
        :class="activeDmUser === user.username ? 'bg-indigo-500/20' : 'hover:bg-[#1a1a2e]'"
      >
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
          :style="{ background: getAvatarColor(user.username) }"
        >
          {{ user.username[0].toUpperCase() }}
        </div>

        <div class="flex flex-col flex-1 min-w-0">
          <span class="text-sm text-slate-200 truncate">{{ user.username }}</span>
          <span class="text-xs" :class="user.isOnline ? 'text-green-400' : 'text-slate-500'">
            {{ user.isOnline ? 'online' : 'offline' }}
          </span>
        </div>

        <div
          v-if="unreadDmCounts[user.username]"
          class="min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center"
        >
          {{ unreadDmCounts[user.username] }}
        </div>

        <div
          v-else
          class="w-2 h-2 rounded-full"
          :class="user.isOnline ? 'bg-green-400 shadow shadow-green-400' : 'bg-slate-600'"
        ></div>
      </div>

      <p
        v-if="allUsers.filter(u => u.username !== username).length === 0"
        class="px-4 text-slate-600 text-sm"
      >
        No other users yet
      </p>
    </div>

    <div class="mt-auto p-4 border-t border-[#2d2d44]">
      <button
        @click="$emit('logout')"
        class="w-full py-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-400/10 text-sm font-medium transition-colors"
      >
        Logout
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  username: String,
  onlineUsers: Array,
  allUsers: { type: Array, default: () => [] },
  rooms: Array,
  currentRoomId: Number,
  activeDmUser: String,
  joinRequests: { type: Array, default: () => [] },
  unreadDmCounts: { type: Object, default: () => ({}) },
  unreadRoomCounts: { type: Object, default: () => ({}) },
  roomMembers: { type: Object, default: () => ({}) }
})

const emit = defineEmits([
  'switchRoom',
  'openDm',
  'logout',
  'createRoom',
  'addUserToRoom',
  'acceptJoin',
  'rejectJoin'
])

const showCreateRoom = ref(false)
const newRoomName = ref('')
const selectedUser = ref('')
const showNewMessage = ref(false)
const userSearch = ref('')

const currentRoom = computed(() =>
  props.rooms.find(room => room.id === props.currentRoomId)
)

const currentRoomMembers = computed(() =>
  new Set((props.roomMembers[props.currentRoomId] || []).map(member => member.toLowerCase()))
)

const addableUsers = computed(() =>
  props.allUsers.filter(user =>
    user.username !== props.username &&
    !currentRoomMembers.value.has(user.username.toLowerCase())
  )
)

const filteredUsers = computed(() => {
  const query = userSearch.value.trim().toLowerCase()
  if (!query) return []
  return props.allUsers.filter(user =>
    user.username !== props.username &&
    user.username.toLowerCase().includes(query)
  )
})

function submitCreateRoom() {
  if (!newRoomName.value.trim()) return
  emit('createRoom', newRoomName.value.trim())
  newRoomName.value = ''
  showCreateRoom.value = false
}

function submitAddUser() {
  if (!selectedUser.value || !props.currentRoomId) return
  emit('addUserToRoom', props.currentRoomId, selectedUser.value)
  selectedUser.value = ''
}

function openSearchedUser(username) {
  emit('openDm', username)
  userSearch.value = ''
  showNewMessage.value = false
}

function getAvatarColor(name) {
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']
  let hash = 0
  for (let c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}
</script>

<style scoped>
.sidebar-scrollbar {
  scrollbar-color: #5b5cf6 #141425;
  scrollbar-width: thin;
}

.sidebar-scrollbar::-webkit-scrollbar {
  width: 10px;
}

.sidebar-scrollbar::-webkit-scrollbar-track {
  background: #141425;
  border-left: 1px solid #2d2d44;
}

.sidebar-scrollbar::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #6b63ff, #4f46e5);
  border: 2px solid #141425;
  border-radius: 999px;
}

.sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, #7c73ff, #5b5cf6);
}

.sidebar-scrollbar::-webkit-scrollbar-corner {
  background: #141425;
}
</style>
