import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";

import type { Blog } from "../types/blog.types";
import { blogService } from "../../studio/services/blogService";

import PoetryAboutPage from "../../templates/poetry/pages/PoetryAboutPage";
import TechnicalAboutPage from "../../templates/technical/pages/TechnicalAboutPage";
import JournalAboutPage from "../../templates/journal/pages/JournalAboutPage";

function BlogAboutPage() {
  const { blogSlug } = useParams();

  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!blogSlug) {
      setLoading(false);
      return;
    }

    const loadedBlog = blogService.getBySlug(blogSlug);

    if (loadedBlog) {
      setBlog(loadedBlog);
    }

    setLoading(false);
  }, [blogSlug]);

  if (loading) {
    return null;
  }

  if (!blog) {
    return <Navigate to="/404" replace />;
  }

  switch (blog.template) {
    case "poetry":
      return <PoetryAboutPage blog={blog} />;

    case "technical":
      return <TechnicalAboutPage blog={blog} />;

    case "journal":
      return <JournalAboutPage blog={blog} />;

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogAboutPage;