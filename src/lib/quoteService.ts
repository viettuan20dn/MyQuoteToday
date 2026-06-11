import { supabase } from "./supabase";
import type { Quote, QuoteInput } from "../types";

const MEDIA_BUCKET = "quote-media";
const IMAGE_MAX_SIZE = 5 * 1024 * 1024;
const AUDIO_MAX_SIZE = 15 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav"
]);

interface QuoteRow {
  id: string;
  text: string;
  author: string | null;
  categories: string[];
  background_path: string | null;
  audio_path: string | null;
  created_at: string;
  updated_at: string;
}

export async function listQuotes(): Promise<Quote[]> {
  const { data, error } = await supabase
    .from("quotes")
    .select(
      "id, text, author, categories, background_path, audio_path, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return Promise.all((data as QuoteRow[]).map(resolveQuoteMedia));
}

export async function createQuote(input: QuoteInput): Promise<Quote> {
  validateFiles(input);

  const { data, error } = await supabase
    .from("quotes")
    .insert({
      text: input.text.trim(),
      author: input.author.trim() || null,
      categories: input.categories
    })
    .select(
      "id, text, author, categories, background_path, audio_path, created_at, updated_at"
    )
    .single();

  if (error) {
    throw error;
  }

  const quote = data as QuoteRow;
  let uploadedPaths = {
    backgroundPath: null as string | null,
    audioPath: null as string | null
  };

  try {
    uploadedPaths = await uploadQuoteMedia(quote.id, input);

    if (uploadedPaths.backgroundPath || uploadedPaths.audioPath) {
      const { data: updatedData, error: updateError } = await supabase
        .from("quotes")
        .update({
          background_path: uploadedPaths.backgroundPath,
          audio_path: uploadedPaths.audioPath
        })
        .eq("id", quote.id)
        .select(
          "id, text, author, categories, background_path, audio_path, created_at, updated_at"
        )
        .single();

      if (updateError) {
        throw updateError;
      }

      return resolveQuoteMedia(updatedData as QuoteRow);
    }

    return resolveQuoteMedia(quote);
  } catch (error) {
    await removeMedia(
      [uploadedPaths.backgroundPath, uploadedPaths.audioPath].filter(
        (path): path is string => Boolean(path)
      )
    ).catch(() => undefined);
    await supabase.from("quotes").delete().eq("id", quote.id);
    throw error;
  }
}

export async function updateQuote(
  quote: Quote,
  input: QuoteInput
): Promise<Quote> {
  validateFiles(input);

  const uploadedPaths = await uploadQuoteMedia(quote.id, input);
  const backgroundPath = input.backgroundFile
    ? uploadedPaths.backgroundPath
    : input.removeBackground
      ? null
      : quote.backgroundPath;
  const audioPath = input.audioFile
    ? uploadedPaths.audioPath
    : input.removeAudio
      ? null
      : quote.audioPath;

  const { data, error } = await supabase
    .from("quotes")
    .update({
      text: input.text.trim(),
      author: input.author.trim() || null,
      categories: input.categories,
      background_path: backgroundPath,
      audio_path: audioPath
    })
    .eq("id", quote.id)
    .select(
      "id, text, author, categories, background_path, audio_path, created_at, updated_at"
    )
    .single();

  if (error) {
    await removeMedia(
      [uploadedPaths.backgroundPath, uploadedPaths.audioPath].filter(
        (path): path is string => Boolean(path)
      )
    );
    throw error;
  }

  const oldPaths = [
    input.backgroundFile || input.removeBackground ? quote.backgroundPath : null,
    input.audioFile || input.removeAudio ? quote.audioPath : null
  ].filter((path): path is string => Boolean(path));

  await removeMedia(oldPaths).catch((error) => {
    console.warn("Không thể xóa media cũ:", error);
  });
  return resolveQuoteMedia(data as QuoteRow);
}

export async function deleteQuote(quote: Quote): Promise<void> {
  const mediaPaths = [quote.backgroundPath, quote.audioPath].filter(
    (path): path is string => Boolean(path)
  );

  const { error } = await supabase.from("quotes").delete().eq("id", quote.id);

  if (error) {
    throw error;
  }

  await removeMedia(mediaPaths).catch((mediaError) => {
    console.warn("Quote đã xóa nhưng không thể dọn media:", mediaError);
  });
}

function validateFiles(input: QuoteInput): void {
  if (input.backgroundFile) {
    if (!IMAGE_TYPES.has(input.backgroundFile.type)) {
      throw new Error("Background chỉ hỗ trợ JPG, PNG hoặc WebP.");
    }

    if (input.backgroundFile.size > IMAGE_MAX_SIZE) {
      throw new Error("Background không được vượt quá 5 MB.");
    }
  }

  if (input.audioFile) {
    if (!AUDIO_TYPES.has(input.audioFile.type)) {
      throw new Error("Nhạc chỉ hỗ trợ MP3, M4A hoặc WAV.");
    }

    if (input.audioFile.size > AUDIO_MAX_SIZE) {
      throw new Error("Nhạc không được vượt quá 15 MB.");
    }
  }
}

async function uploadQuoteMedia(
  quoteId: string,
  input: QuoteInput
): Promise<{ backgroundPath: string | null; audioPath: string | null }> {
  const user = (await supabase.auth.getUser()).data.user;

  if (!user) {
    throw new Error("Phiên đăng nhập đã hết hạn.");
  }

  const result = {
    backgroundPath: null as string | null,
    audioPath: null as string | null
  };

  try {
    if (input.backgroundFile) {
      result.backgroundPath = await uploadFile(
        user.id,
        quoteId,
        "background",
        input.backgroundFile
      );
    }

    if (input.audioFile) {
      result.audioPath = await uploadFile(
        user.id,
        quoteId,
        "audio",
        input.audioFile
      );
    }
  } catch (error) {
    await removeMedia(
      [result.backgroundPath, result.audioPath].filter(
        (path): path is string => Boolean(path)
      )
    ).catch(() => undefined);
    throw error;
  }

  return result;
}

async function uploadFile(
  userId: string,
  quoteId: string,
  kind: "background" | "audio",
  file: File
): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "file";
  const path = `${userId}/${quoteId}/${kind}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type });

  if (error) {
    throw error;
  }

  return path;
}

async function removeMedia(paths: string[]): Promise<void> {
  if (paths.length === 0) {
    return;
  }

  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(paths);

  if (error) {
    throw error;
  }
}

async function resolveQuoteMedia(row: QuoteRow): Promise<Quote> {
  const [backgroundUrl, audioUrl] = await Promise.all([
    createSignedUrl(row.background_path),
    createSignedUrl(row.audio_path)
  ]);

  return {
    id: row.id,
    text: row.text,
    author: row.author,
    categories: row.categories,
    backgroundPath: row.background_path,
    audioPath: row.audio_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    backgroundUrl,
    audioUrl
  };
}

async function createSignedUrl(path: string | null): Promise<string | null> {
  if (!path) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error) {
    throw error;
  }

  return data.signedUrl;
}
