import { computed, ref, onUnmounted } from 'vue'
import * as signalR from '@microsoft/signalr'
import { HUB_URL } from '../config/api'

export function useChat(username) {

  // ── State ──────────────────────────────────────────
  const messages      = ref([])
  const dmMessages    = ref({}) // { username: [messages] }
  const activeDmUser  = ref(null)
  const onlineUsers   = ref([])
  const roomTypingUsers = ref([])
  const dmTypingUsers   = ref([])
  const typingUsers     = computed(() =>
    activeDmUser.value ? dmTypingUsers.value : roomTypingUsers.value
  )
  const rooms         = ref([])
  const roomMembers   = ref({})
  const allUsers      = ref([])
  const currentRoomId = ref(null)
  const connected     = ref(false)
  const reconnecting  = ref(false)
  const error         = ref(null)
  const joinRequests = ref([]) // admin sees these
  const unreadDmCounts = ref(loadJson(`chat_unread_dm_${username}`, {}))
  const unreadRoomCounts = ref(loadJson(`chat_unread_rooms_${username}`, {}))
  const queuedMessages = ref(loadJson(`chat_outbox_${username}`, []))
  

  let connection  = null
  let typingTimer = null

  function loadJson(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
      return fallback
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value))
  }

  function saveUnreadCounts() {
    saveJson(`chat_unread_dm_${username}`, unreadDmCounts.value)
    saveJson(`chat_unread_rooms_${username}`, unreadRoomCounts.value)
  }

  function saveQueue() {
    saveJson(`chat_outbox_${username}`, queuedMessages.value)
  }

  function incrementCount(countsRef, key) {
    countsRef.value = {
      ...countsRef.value,
      [key]: (countsRef.value[key] || 0) + 1
    }
    saveUnreadCounts()
  }

  function clearCount(countsRef, key) {
    if (!countsRef.value[key]) return
    const next = { ...countsRef.value }
    delete next[key]
    countsRef.value = next
    saveUnreadCounts()
  }

  function canSendNow() {
    return connection &&
      connected.value &&
      connection.state === signalR.HubConnectionState.Connected
  }

  function queueMessage(message) {
    queuedMessages.value = [...queuedMessages.value, message]
    saveQueue()
  }

  function removeQueuedMessage(id) {
    queuedMessages.value = queuedMessages.value.filter(message => message.id !== id)
    saveQueue()
  }

  // ── Build connection ───────────────────────────────
  function buildConnection() {
    const token = localStorage.getItem('chat_token')
    return new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => token
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: retryContext => {
          const delays = [1000, 2000, 5000, 10000]
          return delays[retryContext.previousRetryCount] ?? 10000
        }
      })
      .configureLogging(signalR.LogLevel.Warning)
      .build()
  }

  // ── Register ALL listeners FIRST ───────────────────
  // This must happen before connection.start()
  function registerListeners() {

    // ── Private message received ───────────────────
connection.on('ReceivePrivateMessage', (msg) => {
  const otherUser = msg.senderId === username
    ? msg.receiverId
    : msg.senderId

  if (!dmMessages.value[otherUser])
    dmMessages.value[otherUser] = []

  if (msg.senderId === username) {
    dmMessages.value[otherUser] = dmMessages.value[otherUser]
      .filter(message => !(message.pending && message.data === msg.data))
  }

  dmMessages.value[otherUser].push({
    ...msg,
    own: msg.senderId === username
  })

  if (activeDmUser.value === otherUser && msg.receiverId === username) {
    markPrivateMessagesSeen(otherUser)
  } else if (msg.receiverId === username) {
    incrementCount(unreadDmCounts, otherUser)
  }
})

// ── DM history loaded ──────────────────────────
connection.on('PrivateHistoryLoaded', (history, otherUserId) => {
  dmMessages.value[otherUserId] = history.map(m => ({
    ...m,
    own: m.senderId === username
  }))
  clearCount(unreadDmCounts, otherUserId)
})

connection.on('PrivateMessagesSeen', (messageIds) => {
  for (const userMessages of Object.values(dmMessages.value)) {
    for (const message of userMessages) {
      if (messageIds.includes(message.id))
        message.seenAt = new Date().toISOString()
    }
  }
})

connection.on('PrivateHistoryCleared', (otherUserId) => {
  dmMessages.value[otherUserId] = []
})

connection.on('PrivateMessageEdited', (updated) => {
  updatePrivateMessage(updated)
})

connection.on('PrivateMessageDeleted', (deleted) => {
  updatePrivateMessage(deleted)
})

    connection.onreconnecting(() => {
      reconnecting.value = true
      connected.value    = false
    })

    connection.onreconnected(async () => {
      reconnecting.value = false
      connected.value    = true
      await connection.invoke('RegisterUser', username)
      if (currentRoomId.value)
        await connection.invoke('JoinRoom', currentRoomId.value)
      await flushQueuedMessages()
    })

    connection.onclose(() => {
      connected.value    = false
      reconnecting.value = false
    })

    // ── Rooms loaded ───────────────────────────────
    connection.on('RoomsLoaded', (roomList) => {
      rooms.value = roomList
      const nextMembers = { ...roomMembers.value }
      for (const room of roomList) {
        if (Array.isArray(room.members))
          nextMembers[room.id] = room.members
      }
      roomMembers.value = nextMembers
    })

    // ── New room created ───────────────────────────
    connection.on('RoomCreated', (room) => {
      rooms.value.push(room)
      if (Array.isArray(room.members)) {
        roomMembers.value = {
          ...roomMembers.value,
          [room.id]: room.members
        }
      }
    })

    // ── Room history ───────────────────────────────
    connection.on('RoomHistoryLoaded', (history, roomId) => {
      if (roomId) {
        activeDmUser.value = null
        currentRoomId.value = roomId
        clearCount(unreadRoomCounts, roomId)
      }
      messages.value = history.map(m => ({
        ...m,
        own: m.senderId === username
      }))
    })

    // ── Join request received (admin only) ────────────
connection.on('JoinRequest', (request) => {
  if (!joinRequests.value.some(r => r.roomId === request.roomId && r.username === request.username))
    joinRequests.value.push(request)
})

// ── Join request sent (requester) ─────────────────
connection.on('JoinRequestSent', (roomName) => {
  error.value = `⏳ Join request sent to #${roomName} admin`
  setTimeout(() => error.value = null, 4000)
})

// ── Join request accepted ──────────────────────────
connection.on('JoinRequestAccepted', (roomId) => {
  joinRoom(roomId)
})

connection.on('RoomAccessGranted', (roomId) => {
  error.value = 'You were added to a room.'
  setTimeout(() => error.value = null, 4000)
})

connection.on('RoomLeft', (roomId) => {
  if (currentRoomId.value === roomId) {
    currentRoomId.value = null
    messages.value = []
  }
})

// ── Join request rejected ──────────────────────────
connection.on('JoinRequestRejected', () => {
  error.value = '❌ Your join request was rejected.'
  setTimeout(() => error.value = null, 4000)
})

    // ── New message ────────────────────────────────
connection.on('RoomMembersLoaded', (roomId, members) => {
  roomMembers.value = {
    ...roomMembers.value,
    [roomId]: members
  }
})

connection.on('JoinRequestSent', (roomName) => {
  error.value = `Join request sent to #${roomName} admin.`
  setTimeout(() => error.value = null, 4000)
})

connection.on('JoinRequestRejected', (roomId, roomName) => {
  error.value = roomName
    ? `Join request denied for #${roomName}.`
    : 'Join request denied.'
  setTimeout(() => error.value = null, 4000)
})

connection.on('JoinRequestResolved', (roomId, requesterUsername) => {
  joinRequests.value = joinRequests.value
    .filter(r => !(r.roomId === roomId && r.username === requesterUsername))
})

    connection.on('ReceiveMessage', (msg) => {
      if (msg.senderId === username) {
        messages.value = messages.value
          .filter(message => !(message.pending && message.data === msg.data && message.roomId === msg.roomId))
      }

      messages.value.push({
        ...msg,
        own: msg.senderId === username
      })

      if (msg.senderId !== username && currentRoomId.value !== msg.roomId)
        incrementCount(unreadRoomCounts, msg.roomId)
    })

    // ── Message edited ─────────────────────────────
    connection.on('MessageEdited', (updated) => {
      const index = messages.value.findIndex(m => m.id === updated.id)
      if (index !== -1)
        messages.value[index] = { ...updated, own: updated.senderId === username }
    })

    // ── Message deleted ────────────────────────────
    connection.on('MessageDeleted', (deleted) => {
      const index = messages.value.findIndex(m => m.id === deleted.id)
      if (index !== -1)
        messages.value[index] = { ...deleted, own: deleted.senderId === username }
    })

    // ── Online users ───────────────────────────────
    connection.on('UsersOnline', (users) => {
      onlineUsers.value = users
    })

    // ── ALL users (online + offline) ───────────────
    connection.on('AllUsersLoaded', (users) => {
      allUsers.value = users
    })

    // ── Typing ─────────────────────────────────────
    connection.on('UserTyping', (senderId, isTyping) => {
      if (senderId === username) return
      if (isTyping) {
        if (!roomTypingUsers.value.includes(senderId))
          roomTypingUsers.value.push(senderId)
      } else {
        roomTypingUsers.value = roomTypingUsers.value.filter(u => u !== senderId)
      }
    })

    // ── Private typing ─────────────────────────────────
    connection.on('PrivateUserTyping', (senderId, isTyping) => {
      if (senderId === username) return
      if (isTyping) {
        if (!dmTypingUsers.value.includes(senderId))
          dmTypingUsers.value.push(senderId)
      } else {
        dmTypingUsers.value = dmTypingUsers.value.filter(u => u !== senderId)
      }
    })

    // ── Error ──────────────────────────────────────
    connection.on('ReceiveError', (errorMsg) => {
      error.value = errorMsg
      setTimeout(() => error.value = null, 4000)
    })

    
  }

  // ── Connect ────────────────────────────────────────
  async function connect() {
    connection = buildConnection()

    // Register ALL listeners BEFORE starting
    registerListeners()

    try {
      await connection.start()
      await connection.invoke('RegisterUser', username)
      await connection.invoke('GetAllUsers')
      connected.value = true
      await flushQueuedMessages()
    } catch (err) {
      error.value = 'Could not connect to server.'
      connected.value = false
    }
  }

  // ── Open DM with a user ────────────────────────────
function updatePrivateMessage(updated) {
  const otherUser = updated.senderId === username
    ? updated.receiverId
    : updated.senderId

  const userMessages = dmMessages.value[otherUser]
  if (!userMessages) return

  const index = userMessages.findIndex(message => message.id === updated.id)
  if (index !== -1) {
    userMessages[index] = {
      ...updated,
      own: updated.senderId === username
    }
  }
}

async function openDm(otherUsername) {
  activeDmUser.value  = otherUsername
  currentRoomId.value = null
  messages.value      = []
  roomTypingUsers.value = []
  dmTypingUsers.value   = []
  clearCount(unreadDmCounts, otherUsername)
  try {
    await connection.invoke('GetPrivateHistory', username, otherUsername)
  } catch {
    error.value = 'Failed to load messages.'
  }
}

async function markPrivateMessagesSeen(otherUsername) {
  if (!connection || !otherUsername) return
  try {
    await connection.invoke('MarkPrivateMessagesSeen', username, otherUsername)
  } catch {}
}

async function clearPrivateHistory() {
  if (!connection || !activeDmUser.value) return
  try {
    await connection.invoke('ClearPrivateHistory', username, activeDmUser.value)
  } catch {
    error.value = 'Failed to clear chat history.'
  }
}

// ── Send DM ────────────────────────────────────────
async function sendPrivateMessage(text) {
  if (!connection || !text.trim() || !activeDmUser.value) return
  const trimmed = text.trim()
  const receiverId = activeDmUser.value

  if (!canSendNow()) {
    const queued = {
      id: `queued-dm-${Date.now()}`,
      type: 'dm',
      receiverId,
      text: trimmed,
      createdAt: new Date().toISOString()
    }
    queueMessage(queued)
    if (!dmMessages.value[receiverId])
      dmMessages.value[receiverId] = []
    dmMessages.value[receiverId].push({
      id: queued.id,
      senderId: username,
      receiverId,
      data: trimmed,
      timestamp: queued.createdAt,
      own: true,
      pending: true
    })
    error.value = 'Message queued. It will send when you are back online.'
    setTimeout(() => error.value = null, 4000)
    return
  }

  try {
    await connection.invoke('SendPrivateMessage', username, receiverId, trimmed)
  } catch {
    const queued = {
      id: `queued-dm-${Date.now()}`,
      type: 'dm',
      receiverId,
      text: trimmed,
      createdAt: new Date().toISOString()
    }
    queueMessage(queued)
    error.value = 'Message queued. It will retry when the connection returns.'
  }
}
  // ── Join a room ────────────────────────────────────
  async function joinRoom(roomId) {
    if (!connection) return
    try {
      await connection.invoke('JoinRoom', roomId)
    } catch {
      error.value = 'Failed to join room.'
    }
  }

  // ── Leave a room ───────────────────────────────────
  async function leaveRoom() {
    if (!connection || !currentRoomId.value) return
    try {
      await connection.invoke('LeaveRoom', currentRoomId.value)
      currentRoomId.value = null
      messages.value = []
    } catch {
      error.value = 'Failed to leave room.'
    }
  }

  // ── Create a room ──────────────────────────────────
  async function createRoom(name, description = '') {
    if (!connection) return
    try {
      await connection.invoke('CreateRoom', name, description)
    } catch {
      error.value = 'Failed to create room.'
    }
  }

  async function addUserToRoom(roomId, usernameToAdd) {
    if (!connection || !roomId || !usernameToAdd) return
    try {
      await connection.invoke('AddUserToRoom', roomId, usernameToAdd)
    } catch {
      error.value = 'Failed to add user.'
    }
  }

  // ── Send message ───────────────────────────────────
  async function sendMessage(text) {
    if (!connection || !text.trim() || !currentRoomId.value) return
    const trimmed = text.trim()
    const roomId = currentRoomId.value

    if (!canSendNow()) {
      const queued = {
        id: `queued-room-${Date.now()}`,
        type: 'room',
        roomId,
        text: trimmed,
        createdAt: new Date().toISOString()
      }
      queueMessage(queued)
      messages.value.push({
        id: queued.id,
        senderId: username,
        data: trimmed,
        timestamp: queued.createdAt,
        roomId,
        own: true,
        pending: true
      })
      error.value = 'Message queued. It will send when you are back online.'
      setTimeout(() => error.value = null, 4000)
      return
    }

    try {
      await connection.invoke('SendMessage', username, trimmed, roomId)
    } catch {
      const queued = {
        id: `queued-room-${Date.now()}`,
        type: 'room',
        roomId,
        text: trimmed,
        createdAt: new Date().toISOString()
      }
      queueMessage(queued)
      error.value = 'Message queued. It will retry when the connection returns.'
    }
  }

  // ── Edit message ───────────────────────────────────
  async function editMessage(messageId, newText) {
    if (!connection) return
    const trimmed = newText.trim()

    if (!trimmed) {
      error.value = 'Message cannot be empty.'
      return
    }

    if (trimmed.length > 500) {
      error.value = 'Message cannot exceed 500 characters.'
      return
    }

    try {
      if (activeDmUser.value) {
        await connection.invoke('EditPrivateMessage', messageId, trimmed, username, activeDmUser.value)
        return
      }

      await connection.invoke('EditMessage', messageId, trimmed, username, currentRoomId.value)
    } catch {
      error.value = 'Failed to edit message.'
    }
  }

  // ── Delete message ─────────────────────────────────
  async function deleteMessage(messageId) {
    if (!connection) return
    try {
      if (activeDmUser.value) {
        await connection.invoke('DeletePrivateMessage', messageId, username, activeDmUser.value)
        return
      }

      await connection.invoke('DeleteMessage', messageId, username, currentRoomId.value)
    } catch {
      error.value = 'Failed to delete message.'
    }
  }

  // ── Typing ─────────────────────────────────────────
  async function sendTyping(isTyping) {
    if (!connection) return
    try {
      if (activeDmUser.value) {
        await connection.invoke('SendPrivateTyping', username, activeDmUser.value, isTyping)
        return
      }

      if (currentRoomId.value)
        await connection.invoke('SendTyping', username, isTyping, currentRoomId.value)
    } catch {}
  }

function handleTyping() {
  sendTyping(true)
  clearTimeout(typingTimer)
  typingTimer = setTimeout(() => sendTyping(false), 1500)
}

// ── Accept join request ────────────────────────────
async function acceptJoinRequest(roomId, requesterUsername) {
  if (!connection) return
  try {
    await connection.invoke('AcceptJoinRequest', roomId, requesterUsername)
    joinRequests.value = joinRequests.value
      .filter(r => !(r.roomId === roomId && r.username === requesterUsername))
    error.value = `${requesterUsername} was added to the room.`
    setTimeout(() => error.value = null, 4000)
  } catch {
    error.value = 'Failed to accept request.'
  }
}

// ── Reject join request ────────────────────────────
async function rejectJoinRequest(roomId, requesterUsername) {
  if (!connection) return
  try {
    await connection.invoke('RejectJoinRequest', roomId, requesterUsername)
    joinRequests.value = joinRequests.value
      .filter(r => !(r.roomId === roomId && r.username === requesterUsername))
    error.value = `Join request denied for ${requesterUsername}.`
    setTimeout(() => error.value = null, 4000)
  } catch {
    error.value = 'Failed to reject request.'
  }
}

  // ── Cleanup ────────────────────────────────────────
async function flushQueuedMessages() {
  if (!canSendNow() || queuedMessages.value.length === 0) return

  for (const message of [...queuedMessages.value]) {
    try {
      if (message.type === 'dm') {
        await connection.invoke('SendPrivateMessage', username, message.receiverId, message.text)
      } else if (message.type === 'room') {
        await connection.invoke('SendMessage', username, message.text, message.roomId)
      }

      removeQueuedMessage(message.id)
    } catch {
      error.value = 'Some queued messages are still waiting for connection.'
      setTimeout(() => error.value = null, 4000)
      return
    }
  }
}

  onUnmounted(async () => {
    clearTimeout(typingTimer)
    if (connection) await connection.stop()
  })

  // ── Expose ─────────────────────────────────────────
return {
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
}
}
