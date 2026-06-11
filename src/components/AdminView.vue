<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import {
  FileAudio,
  Image,
  ImagePlus,
  Pencil,
  Plus,
  Save,
  Trash2,
  X
} from "@lucide/vue";
import { quoteCategories } from "../data/categories";
import {
  createQuote,
  deleteQuote,
  updateQuote
} from "../lib/quoteService";
import type { Quote, QuoteInput } from "../types";

const props = defineProps<{
  quotes: Quote[];
  loading: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const form = reactive<QuoteInput>({
  text: "",
  author: "",
  categories: [],
  backgroundFile: null,
  audioFile: null,
  removeBackground: false,
  removeAudio: false
});
const editingQuote = ref<Quote | null>(null);
const deletingQuote = ref<Quote | null>(null);
const saving = ref(false);
const deleting = ref(false);
const errorMessage = ref("");
const successMessage = ref("");
const backgroundInput = ref<HTMLInputElement | null>(null);
const audioInput = ref<HTMLInputElement | null>(null);

const formTitle = computed(() =>
  editingQuote.value ? "Chỉnh sửa quote" : "Thêm quote mới"
);
const existingBackground = computed(() =>
  editingQuote.value && !form.removeBackground
    ? editingQuote.value.backgroundUrl
    : null
);
const existingAudio = computed(() =>
  editingQuote.value && !form.removeAudio
    ? editingQuote.value.audioPath
    : null
);

async function submit(): Promise<void> {
  errorMessage.value = "";
  successMessage.value = "";

  if (!form.text.trim()) {
    errorMessage.value = "Nhập nội dung quote trước khi lưu.";
    return;
  }

  saving.value = true;

  try {
    if (editingQuote.value) {
      await updateQuote(editingQuote.value, form);
      successMessage.value = "Đã cập nhật quote.";
    } else {
      await createQuote(form);
      successMessage.value = "Đã thêm quote.";
    }

    resetForm(false);
    emit("changed");
  } catch (error) {
    errorMessage.value = getErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

function startEdit(quote: Quote): void {
  editingQuote.value = quote;
  form.text = quote.text;
  form.author = quote.author ?? "";
  form.categories = [...quote.categories];
  form.backgroundFile = null;
  form.audioFile = null;
  form.removeBackground = false;
  form.removeAudio = false;
  errorMessage.value = "";
  successMessage.value = "";
  resetFileInputs();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm(clearMessages = true): void {
  editingQuote.value = null;
  form.text = "";
  form.author = "";
  form.categories = [];
  form.backgroundFile = null;
  form.audioFile = null;
  form.removeBackground = false;
  form.removeAudio = false;
  resetFileInputs();

  if (clearMessages) {
    errorMessage.value = "";
    successMessage.value = "";
  }
}

function toggleCategory(category: string): void {
  form.categories = form.categories.includes(category)
    ? form.categories.filter((item) => item !== category)
    : [...form.categories, category];
}

function selectBackground(event: Event): void {
  const input = event.target as HTMLInputElement;
  form.backgroundFile = input.files?.[0] ?? null;
  form.removeBackground = false;
}

function selectAudio(event: Event): void {
  const input = event.target as HTMLInputElement;
  form.audioFile = input.files?.[0] ?? null;
  form.removeAudio = false;
}

function clearBackground(): void {
  form.backgroundFile = null;
  form.removeBackground = Boolean(editingQuote.value?.backgroundPath);
  if (backgroundInput.value) backgroundInput.value.value = "";
}

function clearAudio(): void {
  form.audioFile = null;
  form.removeAudio = Boolean(editingQuote.value?.audioPath);
  if (audioInput.value) audioInput.value.value = "";
}

async function confirmDelete(): Promise<void> {
  if (!deletingQuote.value) return;

  deleting.value = true;

  try {
    await deleteQuote(deletingQuote.value);
    if (editingQuote.value?.id === deletingQuote.value.id) resetForm();
    deletingQuote.value = null;
    emit("changed");
  } catch (error) {
    errorMessage.value = getErrorMessage(error);
  } finally {
    deleting.value = false;
  }
}

function resetFileInputs(): void {
  if (backgroundInput.value) backgroundInput.value.value = "";
  if (audioInput.value) audioInput.value.value = "";
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Không thể hoàn tất thao tác. Thử lại sau.";
}
</script>

<template>
  <section class="admin-layout">
    <header class="admin-header">
      <div>
        <p>Thư viện cá nhân</p>
        <h1>{{ formTitle }}</h1>
      </div>
      <button
        v-if="editingQuote"
        class="secondary-button"
        type="button"
        @click="resetForm()"
      >
        <Plus :size="18" aria-hidden="true" />
        Tạo quote mới
      </button>
    </header>

    <form class="quote-form" @submit.prevent="submit">
      <label class="field field-wide">
        <span>Nội dung</span>
        <textarea v-model="form.text" rows="5" required />
      </label>

      <label class="field">
        <span>Tác giả / ghi chú</span>
        <input v-model="form.author" type="text" />
      </label>

      <fieldset class="category-field">
        <legend>Thể loại</legend>
        <div class="category-options">
          <label
            v-for="category in quoteCategories"
            :key="category"
            :class="{ selected: form.categories.includes(category) }"
          >
            <input
              type="checkbox"
              :checked="form.categories.includes(category)"
              @change="toggleCategory(category)"
            />
            {{ category }}
          </label>
        </div>
      </fieldset>

      <div class="media-grid">
        <div class="media-field">
          <div class="media-label">
            <Image :size="18" aria-hidden="true" />
            <span>Background</span>
          </div>
          <p>JPG, PNG hoặc WebP, tối đa 5 MB.</p>

          <div
            v-if="form.backgroundFile || existingBackground"
            class="selected-file"
          >
            <span>
              {{
                form.backgroundFile?.name ||
                (form.removeBackground ? "" : "Background hiện tại")
              }}
            </span>
            <button
              class="icon-button subtle"
              type="button"
              aria-label="Bỏ background"
              title="Bỏ background"
              @click="clearBackground"
            >
              <X :size="17" aria-hidden="true" />
            </button>
          </div>

          <label class="upload-button">
            <ImagePlus :size="18" aria-hidden="true" />
            Chọn ảnh
            <input
              ref="backgroundInput"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              @change="selectBackground"
            />
          </label>
        </div>

        <div class="media-field">
          <div class="media-label">
            <FileAudio :size="18" aria-hidden="true" />
            <span>Nhạc</span>
          </div>
          <p>MP3, M4A hoặc WAV, tối đa 15 MB.</p>

          <div v-if="form.audioFile || existingAudio" class="selected-file">
            <span>
              {{
                form.audioFile?.name ||
                (form.removeAudio ? "" : "File nhạc hiện tại")
              }}
            </span>
            <button
              class="icon-button subtle"
              type="button"
              aria-label="Bỏ nhạc"
              title="Bỏ nhạc"
              @click="clearAudio"
            >
              <X :size="17" aria-hidden="true" />
            </button>
          </div>

          <label class="upload-button">
            <FileAudio :size="18" aria-hidden="true" />
            Chọn nhạc
            <input
              ref="audioInput"
              type="file"
              accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav"
              @change="selectAudio"
            />
          </label>
        </div>
      </div>

      <p v-if="errorMessage" class="form-message is-error" role="alert">
        {{ errorMessage }}
      </p>
      <p v-if="successMessage" class="form-message is-success" role="status">
        {{ successMessage }}
      </p>

      <div class="form-actions">
        <button class="primary-button" type="submit" :disabled="saving">
          <Save v-if="editingQuote" :size="18" aria-hidden="true" />
          <Plus v-else :size="18" aria-hidden="true" />
          {{ saving ? "Đang lưu..." : editingQuote ? "Lưu thay đổi" : "Thêm quote" }}
        </button>
        <button
          v-if="editingQuote"
          class="secondary-button"
          type="button"
          @click="resetForm()"
        >
          Hủy
        </button>
      </div>
    </form>

    <section class="saved-section" aria-labelledby="saved-title">
      <header class="saved-header">
        <h2 id="saved-title">Quote của bạn</h2>
        <span>{{ quotes.length }}</span>
      </header>

      <div v-if="loading" class="saved-loading" aria-label="Đang tải quote">
        <span v-for="index in 3" :key="index" />
      </div>

      <div v-else-if="quotes.length === 0" class="admin-empty">
        <p>Chưa có quote nào. Form phía trên là nơi bạn bắt đầu.</p>
      </div>

      <div v-else class="saved-list">
        <article v-for="quote in quotes" :key="quote.id" class="saved-quote">
          <div
            v-if="quote.backgroundUrl"
            class="saved-quote-image"
            :style="{ backgroundImage: `url('${quote.backgroundUrl}')` }"
            aria-label="Có background"
          />
          <div class="saved-quote-copy">
            <p>{{ quote.text }}</p>
            <footer>{{ quote.author || "Không có tác giả" }}</footer>
            <div v-if="quote.categories.length" class="saved-tags">
              <span v-for="category in quote.categories" :key="category">
                {{ category }}
              </span>
            </div>
            <span v-if="quote.audioPath" class="media-status">
              <FileAudio :size="15" aria-hidden="true" />
              Có nhạc
            </span>
          </div>
          <div class="saved-actions">
            <button
              class="icon-button"
              type="button"
              aria-label="Sửa quote"
              title="Sửa quote"
              @click="startEdit(quote)"
            >
              <Pencil :size="18" aria-hidden="true" />
            </button>
            <button
              class="icon-button danger"
              type="button"
              aria-label="Xóa quote"
              title="Xóa quote"
              @click="deletingQuote = quote"
            >
              <Trash2 :size="18" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    </section>

    <div v-if="deletingQuote" class="modal-backdrop" @click.self="deletingQuote = null">
      <section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <h2 id="delete-title">Xóa quote này?</h2>
        <p>Quote và media đi kèm sẽ bị xóa vĩnh viễn.</p>
        <div class="dialog-actions">
          <button
            class="secondary-button"
            type="button"
            :disabled="deleting"
            @click="deletingQuote = null"
          >
            Hủy
          </button>
          <button
            class="danger-button"
            type="button"
            :disabled="deleting"
            @click="confirmDelete"
          >
            <Trash2 :size="18" aria-hidden="true" />
            {{ deleting ? "Đang xóa..." : "Xóa" }}
          </button>
        </div>
      </section>
    </div>
  </section>
</template>
