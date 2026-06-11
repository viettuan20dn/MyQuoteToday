<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { Music, RefreshCw, Volume2, VolumeX } from "@lucide/vue";
import { getLocalDateKey, pickDailyQuote } from "../lib/dailyQuote";
import type { Quote } from "../types";

const props = defineProps<{
  quotes: Quote[];
  loading: boolean;
}>();

const now = ref(new Date());
const testQuoteId = ref<string | null>(null);
const audioElement = ref<HTMLAudioElement | null>(null);
const isPlaying = ref(false);

const todayKey = computed(() => getLocalDateKey(now.value));
const todayLabel = computed(() =>
  now.value.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  })
);
const dailyQuote = computed(() => pickDailyQuote(props.quotes, todayKey.value));
const displayedQuote = computed(
  () =>
    props.quotes.find((quote) => quote.id === testQuoteId.value) ??
    dailyQuote.value
);
const hasBackground = computed(() => Boolean(displayedQuote.value?.backgroundUrl));
const quoteStyle = computed(() =>
  displayedQuote.value?.backgroundUrl
    ? { backgroundImage: `url("${displayedQuote.value.backgroundUrl}")` }
    : undefined
);

let timerId: number | undefined;

onMounted(() => {
  timerId = window.setInterval(() => {
    now.value = new Date();
  }, 60_000);
});

onUnmounted(() => {
  if (timerId) window.clearInterval(timerId);
});

watch(
  () => displayedQuote.value?.id,
  () => {
    stopAudio();
  }
);

watch(
  () => props.quotes.map((quote) => quote.id).join(","),
  () => {
    if (
      testQuoteId.value &&
      !props.quotes.some((quote) => quote.id === testQuoteId.value)
    ) {
      testQuoteId.value = null;
    }
  }
);

function showNextTestQuote(): void {
  if (props.quotes.length < 2 || !displayedQuote.value) return;

  const currentIndex = props.quotes.findIndex(
    (quote) => quote.id === displayedQuote.value?.id
  );
  const nextIndex = (currentIndex + 1) % props.quotes.length;
  testQuoteId.value = props.quotes[nextIndex].id;
}

async function toggleAudio(): Promise<void> {
  if (!audioElement.value || !displayedQuote.value?.audioUrl) return;

  if (isPlaying.value) {
    audioElement.value.pause();
    isPlaying.value = false;
    return;
  }

  try {
    await audioElement.value.play();
    isPlaying.value = true;
  } catch {
    isPlaying.value = false;
  }
}

function stopAudio(): void {
  if (!audioElement.value) return;
  audioElement.value.pause();
  audioElement.value.currentTime = 0;
  isPlaying.value = false;
}
</script>

<template>
  <section class="quote-layout" aria-live="polite">
    <div
      class="quote-surface"
      :class="{ 'has-background': hasBackground }"
      :style="quoteStyle"
    >
      <div class="quote-content">
        <div class="quote-meta">
          <span>Hôm nay</span>
          <time :datetime="todayKey">{{ todayLabel }}</time>
        </div>

        <div v-if="loading" class="quote-skeleton" aria-label="Đang tải quote">
          <span />
          <span />
          <span />
        </div>

        <template v-else-if="displayedQuote">
          <blockquote>
            <p>{{ displayedQuote.text }}</p>
            <footer v-if="displayedQuote.author">
              {{ displayedQuote.author }}
            </footer>
          </blockquote>

          <div v-if="displayedQuote.categories.length" class="quote-tags">
            <span
              v-for="category in displayedQuote.categories"
              :key="category"
            >
              {{ category }}
            </span>
          </div>

          <div class="quote-actions">
            <button
              class="secondary-button"
              type="button"
              :disabled="quotes.length < 2"
              title="Chỉ dùng để kiểm thử"
              @click="showNextTestQuote"
            >
              <RefreshCw :size="17" aria-hidden="true" />
              Đổi quote (test)
            </button>

            <button
              v-if="displayedQuote.audioUrl"
              class="icon-button audio-button"
              type="button"
              :aria-label="isPlaying ? 'Tắt nhạc' : 'Bật nhạc'"
              :title="isPlaying ? 'Tắt nhạc' : 'Bật nhạc'"
              @click="toggleAudio"
            >
              <VolumeX v-if="isPlaying" :size="19" aria-hidden="true" />
              <Volume2 v-else :size="19" aria-hidden="true" />
            </button>
          </div>

          <audio
            v-if="displayedQuote.audioUrl"
            ref="audioElement"
            :src="displayedQuote.audioUrl"
            loop
            @ended="isPlaying = false"
            @pause="isPlaying = false"
          />
        </template>

        <div v-else class="empty-today">
          <Music :size="24" aria-hidden="true" />
          <h1>Chưa có quote nào</h1>
          <p>Thêm quote đầu tiên để bắt đầu bộ sưu tập của bạn.</p>
          <a class="primary-button link-button" href="#/admin">Thêm quote</a>
        </div>
      </div>
    </div>
  </section>
</template>
