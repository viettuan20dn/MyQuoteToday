<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { LogOut } from "@lucide/vue";
import AdminView from "./components/AdminView.vue";
import AuthView from "./components/AuthView.vue";
import TodayView from "./components/TodayView.vue";
import { listQuotes } from "./lib/quoteService";
import { supabase } from "./lib/supabase";
import type { Quote } from "./types";

type RouteName = "today" | "admin";
type AuthMode = "login" | "reset";

const session = ref<Session | null>(null);
const authLoading = ref(true);
const quotes = ref<Quote[]>([]);
const quotesLoading = ref(false);
const appError = ref("");
const route = ref<RouteName>(readRoute());
const authMode = ref<AuthMode>(
  new URLSearchParams(window.location.search).get("reset") === "true"
    ? "reset"
    : "login"
);

const isAdmin = computed(() => route.value === "admin");
const showAuth = computed(
  () => !session.value || authMode.value === "reset"
);

let authSubscription: { unsubscribe: () => void } | undefined;

onMounted(async () => {
  window.addEventListener("hashchange", syncRoute);

  const {
    data: { session: currentSession }
  } = await supabase.auth.getSession();

  session.value = currentSession;
  authLoading.value = false;

  if (currentSession && authMode.value !== "reset") {
    await refreshQuotes();
  }

  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange(
    (event: AuthChangeEvent, nextSession: Session | null) => {
      session.value = nextSession;

      if (event === "PASSWORD_RECOVERY") {
        authMode.value = "reset";
        return;
      }

      if (event === "SIGNED_OUT") {
        quotes.value = [];
        authMode.value = "login";
        return;
      }

      if (nextSession && authMode.value !== "reset") {
        window.setTimeout(() => void refreshQuotes(), 0);
      }
    }
  );

  authSubscription = subscription;
});

onUnmounted(() => {
  window.removeEventListener("hashchange", syncRoute);
  authSubscription?.unsubscribe();
});

async function refreshQuotes(): Promise<void> {
  if (!session.value) return;

  quotesLoading.value = true;
  appError.value = "";

  try {
    quotes.value = await listQuotes();
  } catch (error) {
    appError.value =
      error instanceof Error
        ? error.message
        : "Không thể tải danh sách quote.";
  } finally {
    quotesLoading.value = false;
  }
}

async function signOut(): Promise<void> {
  appError.value = "";
  const { error } = await supabase.auth.signOut();

  if (error) appError.value = error.message;
}

function finishPasswordReset(): void {
  authMode.value = "login";
  window.history.replaceState({}, "", window.location.pathname);

  if (session.value) void refreshQuotes();
}

function readRoute(): RouteName {
  return window.location.hash === "#/admin" ? "admin" : "today";
}

function syncRoute(): void {
  route.value = readRoute();
}
</script>

<template>
  <div v-if="authLoading" class="app-loading" aria-label="Đang mở ứng dụng">
    <span />
    <span />
  </div>

  <AuthView
    v-else-if="showAuth"
    :initial-mode="authMode"
    @reset-complete="finishPasswordReset"
  />

  <main v-else class="app-shell" :class="{ 'is-admin': isAdmin }">
    <nav class="topbar" aria-label="Chính">
      <a class="brand" href="#/">My Quote Today</a>

      <div class="topbar-actions">
        <div class="nav-links">
          <a href="#/" :aria-current="!isAdmin ? 'page' : undefined">
            Hôm nay
          </a>
          <a href="#/admin" :aria-current="isAdmin ? 'page' : undefined">
            Admin
          </a>
        </div>

        <span class="user-email" :title="session?.user.email">
          {{ session?.user.email }}
        </span>
        <button
          class="icon-button logout-button"
          type="button"
          aria-label="Đăng xuất"
          title="Đăng xuất"
          @click="signOut"
        >
          <LogOut :size="18" aria-hidden="true" />
        </button>
      </div>
    </nav>

    <p v-if="appError" class="app-error" role="alert">{{ appError }}</p>

    <AdminView
      v-if="isAdmin"
      :quotes="quotes"
      :loading="quotesLoading"
      @changed="refreshQuotes"
    />
    <TodayView v-else :quotes="quotes" :loading="quotesLoading" />
  </main>
</template>
