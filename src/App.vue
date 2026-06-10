<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { seedQuotes } from "./data/quotes";
import { getLocalDateKey, pickDailyQuote } from "./lib/dailyQuote";
import { loadSavedQuotes, saveSavedQuotes } from "./lib/storage";
import type { Quote } from "./types";

const now = ref(new Date());
const route = ref(readRoute());
const savedQuotes = ref<Quote[]>(loadSavedQuotes());
const form = ref({
  text: "",
  author: ""
});
const errorMessage = ref("");

const todayKey = computed(() => getLocalDateKey(now.value));
const todayLabel = computed(() =>
  now.value.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  })
);
const isAdmin = computed(() => route.value === "admin");
const quotePoolForToday = computed(() => [
  ...seedQuotes,
  ...savedQuotes.value.filter((quote) => isAvailableToday(quote, todayKey.value))
]);
const dailyQuote = computed(() => pickDailyQuote(quotePoolForToday.value, todayKey.value));

let timerId: number | undefined;

onMounted(() => {
  window.addEventListener("hashchange", syncRoute);
  timerId = window.setInterval(() => {
    now.value = new Date();
  }, 60_000);
});

onUnmounted(() => {
  window.removeEventListener("hashchange", syncRoute);

  if (timerId) {
    window.clearInterval(timerId);
  }
});

function readRoute(): "today" | "admin" {
  return window.location.hash === "#/admin" ? "admin" : "today";
}

function syncRoute(): void {
  route.value = readRoute();
}

function addQuote(): void {
  const text = form.value.text.trim();
  const author = form.value.author.trim();

  if (!text) {
    errorMessage.value = "Nhập nội dung quote trước khi lưu.";
    return;
  }

  const quote: Quote = {
    id: createId(),
    text,
    author: author || undefined,
    createdAt: new Date().toISOString()
  };

  savedQuotes.value = [quote, ...savedQuotes.value];
  saveSavedQuotes(savedQuotes.value);
  form.value = { text: "", author: "" };
  errorMessage.value = "";
}

function removeQuote(id: string): void {
  savedQuotes.value = savedQuotes.value.filter((quote) => quote.id !== id);
  saveSavedQuotes(savedQuotes.value);
}

function createId(): string {
  if ("randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isAvailableToday(quote: Quote, dateKey: string): boolean {
  if (!quote.createdAt) {
    return true;
  }

  const createdDate = new Date(quote.createdAt);

  if (Number.isNaN(createdDate.getTime())) {
    return true;
  }

  return getLocalDateKey(createdDate) < dateKey;
}
</script>

<template>
  <main class="app-shell" :class="{ 'is-admin': isAdmin }">
    <nav class="topbar" aria-label="Chính">
      <a class="brand" href="#/">My Quote Today</a>
      <div class="nav-links">
        <a href="#/" :aria-current="!isAdmin ? 'page' : undefined">Hôm nay</a>
        <a href="#/admin" :aria-current="isAdmin ? 'page' : undefined">Admin</a>
      </div>
    </nav>

    <section v-if="!isAdmin" class="quote-layout" aria-live="polite">
      <div class="quote-surface">
        <div class="quote-meta">
          <span>Hôm nay</span>
          <time :datetime="todayKey">{{ todayLabel }}</time>
        </div>

        <blockquote v-if="dailyQuote">
          <p>{{ dailyQuote.text }}</p>
          <footer v-if="dailyQuote.author">{{ dailyQuote.author }}</footer>
        </blockquote>

        <p v-else class="empty-copy">Chưa có quote nào.</p>
      </div>
    </section>

    <section v-else class="admin-layout">
      <div class="admin-header">
        <p class="section-kicker">Admin local</p>
        <h1>Thêm quote</h1>
      </div>

      <form class="quote-form" @submit.prevent="addQuote">
        <div class="field">
          <label for="quoteText">Nội dung</label>
          <textarea id="quoteText" v-model="form.text" rows="5" required />
        </div>

        <div class="field">
          <label for="quoteAuthor">Tác giả / ghi chú</label>
          <input id="quoteAuthor" v-model="form.author" type="text" />
        </div>

        <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>

        <button type="submit">Thêm quote</button>
      </form>

      <section class="saved-section" aria-labelledby="savedQuotesTitle">
        <header class="saved-header">
          <h2 id="savedQuotesTitle">Quote đã thêm</h2>
          <span>{{ savedQuotes.length }}</span>
        </header>

        <p v-if="savedQuotes.length === 0" class="empty-copy">
          Chưa có quote nào trong browser này.
        </p>

        <div v-else class="saved-list">
          <article v-for="quote in savedQuotes" :key="quote.id" class="saved-quote">
            <p>{{ quote.text }}</p>
            <footer>{{ quote.author || "Không có nguồn" }}</footer>
            <button type="button" @click="removeQuote(quote.id)">Xóa</button>
          </article>
        </div>
      </section>
    </section>
  </main>
</template>
