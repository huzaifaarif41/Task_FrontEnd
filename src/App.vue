<template>
  <div class="min-h-screen bg-[#0f0f1a]">
    <AuthPage v-if="!username" @authenticated="onAuthenticated" />
    <ChatPage v-else :username="username" @logout="onLogout" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AuthPage from './pages/AuthPage.vue'
import ChatPage from './pages/ChatPage.vue'
import { useAuth } from './composables/useAuth'

const { getSavedUser, logout } = useAuth()

const username = ref('')

// ── Check if user is already logged in ────────────
onMounted(() => {
  const saved = getSavedUser()
  if (saved.token && saved.username) {
    username.value = saved.username
  }
})

function onAuthenticated(name) {
  username.value = name
}

function onLogout() {
  logout()
  username.value = ''
}
</script>