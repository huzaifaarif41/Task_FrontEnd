<template>
  <div class="h-screen bg-[#0f0f1a] flex items-center justify-center overflow-hidden">
    <div class="flex w-[960px] h-[90vh] min-h-0 bg-[#1a1a2e] border border-[#2d2d44] rounded-2xl overflow-hidden shadow-2xl">
<Sidebar
  :username="username"
  :onlineUsers="onlineUsers"
  :allUsers="allUsers"
  :rooms="rooms"
  :currentRoomId="currentRoomId"
  :activeDmUser="activeDmUser"
  :joinRequests="joinRequests"
  :unreadDmCounts="unreadDmCounts"
  :unreadRoomCounts="unreadRoomCounts"
  :roomMembers="roomMembers"
  @switchRoom="switchToRoom"
  @openDm="switchToDm"
  @logout="$emit('logout')"
  @createRoom="createRoom"
  @addUserToRoom="addUserToRoom"
  @acceptJoin="acceptJoinRequest"
  @rejectJoin="rejectJoinRequest"
/>
      <div class="flex-1 min-w-0 min-h-0 flex flex-col">
        <ReconnectBanner :reconnecting="reconnecting" />

        <div
          v-if="error && !activeDmUser && !currentRoomId"
          class="shrink-0 bg-indigo-500/10 text-indigo-200 text-sm px-6 py-3 border-b border-indigo-500/30"
        >
          {{ error }}
        </div>

        <!-- DM Chat -->
        <ChatWindow
          v-if="activeDmUser"
          :username="username"
          :messages="dmMessages[activeDmUser] || []"
          :typingUsers="typingUsers"
          :connected="connected"
          :error="error"
          :isDm="true"
          :dmUser="activeDmUser"
          :dmUserOnline="activeDmUserOnline"
          @send="sendPrivateMessage"
          @typing="handleTyping"
          @clearChat="clearPrivateHistory"
          @edit="editMessage"
          @delete="deleteMessage"
        />

        <!-- Room Chat -->
        <ChatWindow
          v-else-if="currentRoomId"
          :username="username"
          :messages="messages"
          :typingUsers="typingUsers"
          :connected="connected"
          :error="error"
          :isDm="false"
          :roomName="activeRoom?.name || ''"
          :roomMembers="roomMembers[currentRoomId] || []"
          @send="sendMessage"
          @typing="handleTyping"
          @leaveRoom="leaveRoom"
          @edit="editMessage"
          @delete="deleteMessage"
        />

        <div
          v-else
          class="flex-1 flex flex-col items-center justify-center gap-3 text-center px-8"
        >
          <div class="text-5xl">💬</div>
          <p class="text-white font-semibold">No conversation selected</p>
          <p class="text-slate-500 text-sm">Choose a direct message or room to start chatting.</p>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useChat } from '../composables/useChat'
import Sidebar from '../components/sidebar/Sidebar.vue'
import ChatWindow from '../components/chat/ChatWindow.vue'
import ReconnectBanner from '../components/chat/ReconnectBanner.vue'

const props = defineProps({ username: String })
defineEmits(['logout'])

const {
  messages,
  onlineUsers,
  allUsers,
  typingUsers,
  rooms,
  roomMembers,
  dmMessages,
  activeDmUser,
  currentRoomId,
  connected,
  reconnecting,
  error,
  unreadDmCounts,
  unreadRoomCounts,
  queuedMessages,
  connect,
  joinRoom,
  leaveRoom,
  createRoom,
  addUserToRoom,
  openDm,
  sendMessage,
  sendPrivateMessage,
  editMessage,
  deleteMessage,
  clearPrivateHistory,
  handleTyping,
  joinRequests,
  acceptJoinRequest,
  rejectJoinRequest,
} = useChat(props.username)

const activeDmUserOnline = computed(() =>
  allUsers.value.some(user =>
    user.username === activeDmUser.value &&
    user.isOnline
  )
)

const activeRoom = computed(() =>
  rooms.value.find(room => room.id === currentRoomId.value)
)

onMounted(() => connect())

function switchToRoom(roomId) {
  activeDmUser.value = null
  joinRoom(roomId)
}

function switchToDm(otherUsername) {
  openDm(otherUsername)
}
</script>
