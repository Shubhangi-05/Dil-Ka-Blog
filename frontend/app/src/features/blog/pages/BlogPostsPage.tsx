import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import type { SupportedLanguage } from "../types/translation.types";
import type { Blog } from "../types/blog.types";
import type { Post } from "../types/post.types";

import { getLocalizedPost } from "../utils/getLocalizedPost";

import { blogService } from "../../studio/services/blogService";
import { postService, initializePosts } from "../../studio/services/postService";

import PoetryPostsPage from "../../templates/poetry/pages/PoetryPostsPage";
import TechnicalPostsPage from "../../templates/technical/pages/TechnicalPostsPage";
import JournalPostsPage from "../../templates/journal/pages/JournalPostsPage";

function BlogPostsPage() {
  const { blogSlug } = useParams();
  const { i18n } = useTranslation();

  const selectedLanguage =
    (i18n.resolvedLanguage ?? "en") as SupportedLanguage;

  const [blog, setBlog] = useState<Blog | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializePosts();

    if (!blogSlug) {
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
      .filter((post) => post.status === "published");

    setPosts(loadedPosts);
    setLoading(false);
  }, [blogSlug]);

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
      return <PoetryPostsPage blog={blog} posts={localizedPosts} />;

    case "technical":
      return <TechnicalPostsPage blog={blog} posts={localizedPosts} />;

    case "journal":
      return <JournalPostsPage blog={blog} posts={localizedPosts} />;

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogPostsPage;