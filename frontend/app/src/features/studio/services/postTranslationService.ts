
import type { PostTranslation, SupportedLanguage } from "../../blog/types/translation.types";
import { postService } from "./postService";

export const postTranslationService = {
  save(
    postId: string,
    translation: PostTranslation
  ): PostTranslation {
    const post = postService.getById(postId);

    if (!post) {
      throw new Error("Post not found");
    }

    if (translation.language === post.defaultLanguage) {
      throw new Error("The default language translation cannot be changed here.");
    }

    const updatedTranslations = [
      ...post.translations.filter(
        (item) => item.language !== translation.language
      ),
      translation,
    ];

    postService.update(postId, {
      translations: updatedTranslations,
      updatedAt: new Date().toISOString(),
    });

    return translation;
  },

  remove(postId: string, language: SupportedLanguage): void {
    const post = postService.getById(postId);

    if (!post) {
      throw new Error("Post not found");
    }

    if (language === post.defaultLanguage) {
      throw new Error("The default language cannot be removed.");
    }

    postService.update(postId, {
      translations: post.translations.filter(
        (item) => item.language !== language
      ),
      updatedAt: new Date().toISOString(),
    });
  },
};
