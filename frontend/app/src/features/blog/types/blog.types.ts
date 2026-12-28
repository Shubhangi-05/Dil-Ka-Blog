import type { SupportedLanguage, BlogTranslation } from "./translation.types";

export type BlogTemplate = "poetry" | "technical" | "journal";

export type Design = {
  template: BlogTemplate;
  palette: "clay" | "forest" | "indigo" | "rose";
  spacing: "compact" | "relaxed";
  font: "serif" | "sans" | "mono";
};

export interface Blog {
  design?: Design | null;
  id: string;
  ownerId?: string;

  slug: string;
  template: BlogTemplate;

  defaultLanguage: SupportedLanguage;

  translations: BlogTranslation[];

  createdAt?: string;
  updatedAt?: string;
}
