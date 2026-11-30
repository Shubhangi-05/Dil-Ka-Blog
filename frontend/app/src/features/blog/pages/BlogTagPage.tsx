import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import type { SupportedLanguage } from "../types/translation.types";
import type { Blog } from "../types/blog.types";
import type { Post } from "../types/post.types";

import { getLocalizedPost } from "../utils/getLocalizedPost";

import { blogService } from "../../studio/services/blogService";
import { postService, initializePosts } from "../../studio/services/postService";

import PoetryTagPage from "../../templates/poetry/pages/PoetryTagPage";
import TechnicalTagPage from "../../templates/technical/pages/TechnicalTagPage";
import JournalTagPage from "../../templates/journal/pages/JournalTagPage";

function BlogTagPage() {
  const { blogSlug, tag } = useParams();
  const { i18n } = useTranslation();

  const selectedLanguage =
    (i18n.resolvedLanguage ?? "en") as SupportedLanguage;

  const [blog, setBlog] = useState<Blog | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializePosts();

    if (!blogSlug || !tag) {
      setLoading(false);
      return;
    }

    const loadedBlog = blogService.getBySlug(blogSlug);

    if (!loadedBlog) {
      setLoading(false);
      return;
    }

    setBlog(loadedBlog);

    const loadedPosts = postService
      .getByBlogId(loadedBlog.id)
      .filter(
        (post) =>
          post.status === "published" &&
          post.tags.some(
            (postTag) =>
              postTag.toLowerCase() === tag.toLowerCase()
          )
      );

    setPosts(loadedPosts);
    setLoading(false);
  }, [blogSlug, tag]);

  if (loading) {
    return null;
  }

  if (!blog) {
    return <Navigate to="/404" replace />;
  }

  const localizedPosts = posts
    .map((post) => {
      const { translation, isFallback } = getLocalizedPost(
        post,
        selectedLanguage
      );

      if (!translation) {
        return null;
      }

      return {
        post,
        translation,
        isFallback,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  switch (blog.template) {
    case "poetry":
      return (
        <PoetryTagPage
          blog={blog}
          tag={tag ?? ""}
          posts={localizedPosts}
        />
      );

    case "technical":
      return (
        <TechnicalTagPage
          blog={blog}
          tag={tag ?? ""}
          posts={localizedPosts}
        />
      );

    case "journal":
      return <JournalTagPage blog={blog} posts={localizedPosts} />;

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogTagPage;