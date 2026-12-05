
import type { Blog } from "../../blog/types/blog.types";
import type {
  BlogTranslation,
  SupportedLanguage,
  TranslationStatus,
} from "../../blog/types/translation.types";

import { blogService } from "./blogService";

export const translationService = {
  getBlogTranslations(blogId: string): BlogTranslation[] {
    const blog = blogService.getById(blogId);
    return blog?.translations ?? [];
  },

  saveBlogTranslation(
    blogId: string,
    translation: BlogTranslation
  ): BlogTranslation {
    const blog = blogService.getById(blogId);

    if (!blog) {
      throw new Error("Blog not found");
    }

    if (translation.language === blog.defaultLanguage) {
      throw new Error("The default language translation cannot be changed here.");
    }

    const updatedTranslations = [
      ...blog.translations.filter(
        (item) => item.language !== translation.language
      ),
      translation,
    ];

    const updatedBlog: Blog = {
      ...blog,
      translations: updatedTranslations,
      updatedAt: new Date().toISOString(),
    };

    blogService.update(updatedBlog);

    return translation;
  },

  removeBlogTranslation(
    blogId: string,
    language: SupportedLanguage
  ): void {
    const blog = blogService.getById(blogId);

    if (!blog) {
      throw new Error("Blog not found");
    }

    if (language === blog.defaultLanguage) {
      throw new Error("The default language cannot be removed.");
    }

    const updatedBlog: Blog = {
      ...blog,
      translations: blog.translations.filter(
        (item) => item.language !== language
      ),
      updatedAt: new Date().toISOString(),
    };

    blogService.update(updatedBlog);
  },

  getTranslationStatus(
    translation: BlogTranslation | undefined
  ): TranslationStatus | "not-added" {
    return translation?.status ?? "not-added";
  },
};
