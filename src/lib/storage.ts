import type { Quote } from "../types";

const STORAGE_KEY = "my-quote-today:local-quotes:v1";

export function loadSavedQuotes(): Quote[] {
  try {
    const rawValue = localStorage.getItem(STORAGE_KEY);
    const parsedValue: unknown = rawValue ? JSON.parse(rawValue) : [];

    if (!Array.isArray(parsedValue)) {
      return [];
    }

    return parsedValue
      .filter(isQuoteLike)
      .map((quote) => ({
        id: quote.id,
        text: quote.text.trim(),
        author: quote.author?.trim(),
        createdAt: quote.createdAt
      }));
  } catch {
    return [];
  }
}

export function saveSavedQuotes(quotes: Quote[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(quotes));
}

function isQuoteLike(value: unknown): value is Quote {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "text" in value &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    (!("author" in value) || typeof value.author === "string") &&
    (!("createdAt" in value) || typeof value.createdAt === "string")
  );
}
