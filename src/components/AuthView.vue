<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { KeyRound, LogIn, Mail, UserPlus } from "@lucide/vue";
import { supabase } from "../lib/supabase";

type AuthMode = "login" | "register" | "forgot" | "reset";

const props = withDefaults(
  defineProps<{
    initialMode?: AuthMode;
  }>(),
  {
    initialMode: "login"
  }
);
const emit = defineEmits<{
  "reset-complete": [];
}>();

const mode = ref<AuthMode>(props.initialMode);
const email = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");
const successMessage = ref("");

const heading = computed(() => {
  if (mode.value === "register") return "Tạo tài khoản";
  if (mode.value === "forgot") return "Khôi phục mật khẩu";
  if (mode.value === "reset") return "Đặt mật khẩu mới";
  return "Đăng nhập";
});

const submitLabel = computed(() => {
  if (mode.value === "register") return "Đăng ký";
  if (mode.value === "forgot") return "Gửi email";
  if (mode.value === "reset") return "Cập nhật mật khẩu";
  return "Đăng nhập";
});

watch(
  () => props.initialMode,
  (nextMode) => {
    mode.value = nextMode;
    clearMessages();
  }
);

async function submit(): Promise<void> {
  clearMessages();

  if (mode.value !== "reset" && !email.value.trim()) {
    errorMessage.value = "Nhập email của bạn.";
    return;
  }

  if (mode.value !== "forgot" && password.value.length < 6) {
    errorMessage.value = "Mật khẩu cần ít nhất 6 ký tự.";
    return;
  }

  if (
    (mode.value === "register" || mode.value === "reset") &&
    password.value !== confirmPassword.value
  ) {
    errorMessage.value = "Hai mật khẩu chưa khớp.";
    return;
  }

  loading.value = true;

  try {
    if (mode.value === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.value.trim(),
        password: password.value
      });

      if (error) throw error;
      return;
    }

    if (mode.value === "register") {
      const { error } = await supabase.auth.signUp({
        email: email.value.trim(),
        password: password.value
      });

      if (error) throw error;
      successMessage.value = "Tài khoản đã được tạo.";
      return;
    }

    if (mode.value === "forgot") {
      const redirectTo = `${window.location.origin}${window.location.pathname}?reset=true`;
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.value.trim(),
        { redirectTo }
      );

      if (error) throw error;
      successMessage.value =
        "Đã gửi hướng dẫn đặt lại mật khẩu. Kiểm tra hộp thư của bạn.";
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: password.value
    });

    if (error) throw error;
    successMessage.value = "Mật khẩu đã được cập nhật.";
    window.history.replaceState({}, "", window.location.pathname);
    emit("reset-complete");
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(error);
  } finally {
    loading.value = false;
  }
}

function setMode(nextMode: AuthMode): void {
  mode.value = nextMode;
  password.value = "";
  confirmPassword.value = "";
  clearMessages();
}

function clearMessages(): void {
  errorMessage.value = "";
  successMessage.value = "";
}

function getAuthErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";

  if (message.toLowerCase().includes("invalid login")) {
    return "Email hoặc mật khẩu không đúng.";
  }

  if (message.toLowerCase().includes("already registered")) {
    return "Email này đã có tài khoản.";
  }

  return message || "Không thể hoàn tất thao tác. Thử lại sau.";
}
</script>

<template>
  <main class="auth-layout">
    <section class="auth-intro">
      <a class="brand brand-large" href="#/">My Quote Today</a>
      <p>Một khoảng riêng để lưu lại điều bạn muốn nhớ.</p>
    </section>

    <section class="auth-panel" :aria-labelledby="'auth-title'">
      <header class="auth-header">
        <p>{{ mode === "login" ? "Chào bạn trở lại" : "My Quote Today" }}</p>
        <h1 id="auth-title">{{ heading }}</h1>
      </header>

      <form class="auth-form" @submit.prevent="submit">
        <label v-if="mode !== 'reset'" class="field">
          <span>Email</span>
          <span class="input-with-icon">
            <Mail :size="18" aria-hidden="true" />
            <input
              v-model="email"
              type="email"
              autocomplete="email"
              required
            />
          </span>
        </label>

        <label v-if="mode !== 'forgot'" class="field">
          <span>{{ mode === "reset" ? "Mật khẩu mới" : "Mật khẩu" }}</span>
          <span class="input-with-icon">
            <KeyRound :size="18" aria-hidden="true" />
            <input
              v-model="password"
              type="password"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              required
            />
          </span>
        </label>

        <label
          v-if="mode === 'register' || mode === 'reset'"
          class="field"
        >
          <span>Nhập lại mật khẩu</span>
          <span class="input-with-icon">
            <KeyRound :size="18" aria-hidden="true" />
            <input
              v-model="confirmPassword"
              type="password"
              autocomplete="new-password"
              required
            />
          </span>
        </label>

        <p v-if="errorMessage" class="form-message is-error" role="alert">
          {{ errorMessage }}
        </p>
        <p v-if="successMessage" class="form-message is-success" role="status">
          {{ successMessage }}
        </p>

        <button class="primary-button auth-submit" type="submit" :disabled="loading">
          <UserPlus v-if="mode === 'register'" :size="18" aria-hidden="true" />
          <Mail v-else-if="mode === 'forgot'" :size="18" aria-hidden="true" />
          <KeyRound v-else-if="mode === 'reset'" :size="18" aria-hidden="true" />
          <LogIn v-else :size="18" aria-hidden="true" />
          {{ loading ? "Đang xử lý..." : submitLabel }}
        </button>
      </form>

      <div class="auth-links">
        <button
          v-if="mode === 'login'"
          class="text-button"
          type="button"
          @click="setMode('forgot')"
        >
          Quên mật khẩu?
        </button>
        <button
          v-if="mode === 'login'"
          class="text-button"
          type="button"
          @click="setMode('register')"
        >
          Tạo tài khoản
        </button>
        <button
          v-else
          class="text-button"
          type="button"
          @click="setMode('login')"
        >
          Quay lại đăng nhập
        </button>
      </div>
    </section>
  </main>
</template>
