import type { SupportedLanguage, BlogTranslation } from "./translation.types";

export type BlogTemplate = "poetry" | "technical" | "journal";

export type Section = "intro" | "featured" | "posts" | "topics" | "about";
export type Design = {
  template: BlogTemplate;
  palette: "clay" | "forest" | "indigo" | "rose" | "midnight" | "paper";
  spacing: "compact" | "relaxed";
  hero: "centered" | "split" | "minimal";
  layout: "grid" | "list" | "magazine";
  corners: "square" | "soft" | "round";
  sections: Section[] | null;
  accent?: string | null;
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
