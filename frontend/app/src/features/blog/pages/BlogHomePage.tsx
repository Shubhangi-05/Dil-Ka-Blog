import { useParams, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";

import type { SupportedLanguage } from "../types/translation.types";
import type { Blog } from "../types/blog.types";
import type { Post } from "../types/post.types";

import { getLocalizedPost } from "../utils/getLocalizedPost";

import { blogService } from "../../studio/services/blogService";
import { postService, initializePosts } from "../../studio/services/postService";

import BlogRenderer from "../components/BlogRenderer";

function BlogHomePage() {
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

  return <BlogRenderer blog={blog} posts={localizedPosts} />;
}

export default BlogHomePage;