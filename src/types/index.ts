export interface ColorPalette {
  hex: string;
  name?: string;
}

export interface PromptCard {
  id: string;
  imageUrl: string;
  prompt: string;
  colors: ColorPalette[];
  categoryId: string | null;
  createdAt: number;
  name?: string;
}

export interface Category {
  id: string;
  name: string;
  createdAt: number;
}

export interface AnalyzeResponse {
  prompt: string;
  colors: ColorPalette[];
}

export interface Folder {
  id: string;
  name: string;
  count: number;
}
