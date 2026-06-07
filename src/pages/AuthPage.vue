<template>
  <div class="min-h-screen bg-[#0f0f1a] flex items-center justify-center">
    <div class="bg-[#1a1a2e] border border-[#2d2d44] rounded-2xl p-10 w-[400px] flex flex-col gap-6 shadow-2xl">

      <!-- Logo + Title -->
      <div class="flex flex-col items-center gap-2">
        <div class="text-5xl">💬</div>
        <h1 class="text-3xl font-bold text-white">ChatApp</h1>
        <p class="text-slate-400 text-sm">
          {{ isLogin ? 'Welcome back!' : 'Create your account' }}
        </p>
      </div>

      <!-- Tab Switch -->
      <div class="flex bg-[#0f0f1a] rounded-xl p-1">
        <button
          @click="isLogin = true"
          class="flex-1 py-2 rounded-lg text-sm font-semibold transition-colors"
          :class="isLogin
            ? 'bg-indigo-500 text-white'
            : 'text-slate-400 hover:text-white'"
        >
          Login
        </button>
        <button
          @click="isLogin = false"
          class="flex-1 py-2 rounded-lg text-sm font-semibold transition-colors"
          :class="!isLogin
            ? 'bg-indigo-500 text-white'
            : 'text-slate-400 hover:text-white'"
        >
          Register
        </button>
      </div>

      <!-- Error -->
      <div
        v-if="error"
        class="bg-red-900/50 text-red-300 text-sm px-4 py-3 rounded-xl border border-red-800"
      >
        ⚠️ {{ error }}
      </div>

      <!-- Form -->
      <div class="flex flex-col gap-4">

        <!-- Username -->
        <div class="flex flex-col gap-1">
          <label class="text-slate-400 text-xs uppercase tracking-widest">
            Username
          </label>
          <input
            v-model="username"
            @keyup.enter="submit"
            type="text"
            maxlength="20"
            placeholder="Enter your username..."
            class="px-4 py-3 rounded-xl bg-[#0f0f1a] border border-[#2d2d44] text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
          />
          <p class="text-slate-600 text-xs mt-1">
            3-20 characters
          </p>
        </div>

        <!-- Password -->
        <div class="flex flex-col gap-1">
          <label class="text-slate-400 text-xs uppercase tracking-widest">
            Password
          </label>
          <div class="relative">
            <input
              v-model="password"
              @keyup.enter="submit"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Enter your password..."
              class="w-full px-4 py-3 rounded-xl bg-[#0f0f1a] border border-[#2d2d44] text-white placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
            />
            <!-- Show/hide password -->
            <button
              @click="showPassword = !showPassword"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors text-sm"
            >
              {{ showPassword ? '🙈' : '👁️' }}
            </button>
          </div>
          <p v-if="!isLogin" class="text-slate-600 text-xs mt-1">
            Minimum 6 characters
          </p>
        </div>

      </div>

      <!-- Submit Button -->
      <button
        @click="submit"
        :disabled="loading || !isUsernameValid || !password.trim()"
        class="w-full py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold transition-colors"
      >
        <span v-if="loading">
          {{ isLogin ? 'Logging in...' : 'Creating account...' }}
        </span>
        <span v-else>
          {{ isLogin ? 'Login →' : 'Create Account →' }}
        </span>
      </button>

      <!-- Switch mode -->
      <p class="text-center text-slate-500 text-sm">
        {{ isLogin ? "Don't have an account?" : "Already have an account?" }}
        <button
          @click="isLogin = !isLogin"
          class="text-indigo-400 hover:text-indigo-300 font-semibold ml-1"
        >
          {{ isLogin ? 'Register' : 'Login' }}
        </button>
      </p>

    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAuth } from '../composables/useAuth'

const emit = defineEmits(['authenticated'])

const { loading, error, login, register } = useAuth()

// ── State ──────────────────────────────────────────
const isLogin      = ref(true)
const username     = ref('')
const password     = ref('')
const showPassword = ref(false)
const isUsernameValid = computed(() => {
  const length = username.value.trim().length
  return length >= 3 && length <= 20
})

// ── Submit ─────────────────────────────────────────
async function submit() {
  if (!isUsernameValid.value || !password.value.trim()) return

  const result = isLogin.value
    ? await login(username.value.trim(), password.value.trim())
    : await register(username.value.trim(), password.value.trim())

  if (result) {
    // Tell App.vue auth succeeded
    emit('authenticated', result.username)
  }
}
</script>
