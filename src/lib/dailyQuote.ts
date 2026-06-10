import type { Quote } from "../types";

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function hashString(value: string): number {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export function pickDailyQuote(quotes: Quote[], dateKey: string): Quote | null {
  const validQuotes = quotes.filter((quote) => quote.text.trim().length > 0);

  if (validQuotes.length === 0) {
    return null;
  }

  return validQuotes[hashString(dateKey) % validQuotes.length];
}
