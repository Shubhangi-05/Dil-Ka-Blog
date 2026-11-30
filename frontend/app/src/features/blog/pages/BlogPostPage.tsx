import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getLocalizedPost } from "../utils/getLocalizedPost";
import type { SupportedLanguage } from "../types/translation.types";
import type { Blog } from "../types/blog.types";
import type { Post } from "../types/post.types";

import { blogService } from "../../studio/services/blogService";
import { postService, initializePosts } from "../../studio/services/postService";

import PoetryPostPage from "../../templates/poetry/pages/PoetryPostPage";
import TechnicalPostPage from "../../templates/technical/pages/TechnicalPostPage";
import JournalPostPage from "../../templates/journal/pages/JournalPostPage";

function BlogPostPage() {
  const { blogSlug, postSlug } = useParams();
  const { i18n } = useTranslation();

  const [blog, setBlog] = useState<Blog | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializePosts();

    if (!blogSlug || !postSlug) {
      setLoading(false);
      return;
    }

    const loadedBlog = blogService.getBySlug(blogSlug);

    if (!loadedBlog) {
      setLoading(false);
      return;
    }

    setBlog(loadedBlog);

    const loadedPost = postService
      .getByBlogId(loadedBlog.id)
      .find(
        (item) =>
          item.slug === postSlug &&
          item.status === "published"
      );

    if (!loadedPost) {
      setLoading(false);
      return;
    }

    setPost(loadedPost);
    setLoading(false);
  }, [blogSlug, postSlug]);

  if (loading) {
    return null;
  }

  if (!blog || !post) {
    return <Navigate to="/404" replace />;
  }

  const selectedLanguage =
    (i18n.resolvedLanguage ?? "en") as SupportedLanguage;

  const { translation, isFallback } = getLocalizedPost(
    post,
    selectedLanguage
  );

  if (!translation) {
    return <Navigate to="/404" replace />;
  }

  switch (blog.template) {
    case "poetry":
      return (
        <PoetryPostPage
          blog={blog}
          post={post}
          translation={translation}
          isFallback={isFallback}
        />
      );

    case "technical":
      return (
        <TechnicalPostPage
          blog={blog}
          post={post}
          translation={translation}
          isFallback={isFallback}
        />
      );

    case "journal":
      return (
        <JournalPostPage
          blog={blog}
          post={post}
          translation={translation}
          isFallback={isFallback}
        />
      );

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogPostPage;