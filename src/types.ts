export interface Quote {
  id: string;
  text: string;
  author: string | null;
  categories: string[];
  backgroundPath: string | null;
  audioPath: string | null;
  createdAt: string;
  updatedAt: string;
  backgroundUrl?: string | null;
  audioUrl?: string | null;
}

export interface QuoteInput {
  text: string;
  author: string;
  categories: string[];
  backgroundFile: File | null;
  audioFile: File | null;
  removeBackground: boolean;
  removeAudio: boolean;
}
