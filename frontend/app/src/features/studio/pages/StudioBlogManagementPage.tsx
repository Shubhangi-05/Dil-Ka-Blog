import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
} from "@mui/material";

import {
  ArticleOutlined,
  SettingsOutlined,
  PaletteOutlined,
  TranslateOutlined,
  Add,
  OpenInNew,
} from "@mui/icons-material";

import { Link, useParams, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import type { Blog } from "../../blog/types/blog.types";
import type { Post } from "../../blog/types/post.types";

import { blogService } from "../services/blogService";
import { postService, initializePosts } from "../services/postService";

function StudioBlogManagementPage() {
  const { id } = useParams<{ id: string }>();

  const [blog, setBlog] = useState<Blog | null>(null);
  const [blogPosts, setBlogPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializePosts();

    if (!id) {
      setLoading(false);
      return;
    }

    const loadedBlog = blogService.getById(id);

    if (!loadedBlog) {
      setLoading(false);
      return;
    }

    setBlog(loadedBlog);

    const loadedPosts = postService.getByBlogId(loadedBlog.id);
    setBlogPosts(loadedPosts);

    setLoading(false);
  }, [id]);

  if (loading) {
    return null;
  }

  if (!blog) {
    return <Navigate to="/404" replace />;
  }

  const publishedPosts = blogPosts.filter(
    (post) => post.status === "published"
  );

  const draftPosts = blogPosts.filter(
    (post) => post.status === "draft"
  );

  const translation = blog.translations.find(
    (item) => item.language === blog.defaultLanguage
  );

  const managementSections = [
    {
      title: "Posts",
      description: "Create, edit, publish and manage your articles.",
      icon: <ArticleOutlined />,
      link: `/studio/blogs/${blog.id}/posts`,
      action: "Manage Posts",
    },
    {
      title: "Blog Settings",
      description: "Update your blog name, description and other details.",
      icon: <SettingsOutlined />,
      link: `/studio/blogs/${blog.id}/settings`,
      action: "Manage Settings",
    },
    {
      title: "Template",
      description: "Customize the appearance and style of your blog.",
      icon: <PaletteOutlined />,
      link: `/studio/blogs/${blog.id}/template`,
      action: "Customize Template",
    },
    {
      title: "Translations",
      description: "Manage translated versions of your blog.",
      icon: <TranslateOutlined />,
      link: `/studio/blogs/${blog.id}/translations`,
      action: "Manage Translations",
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: 2,
          mb: 4,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {translation?.name ?? blog.slug}
          </Typography>

          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            Manage your blog and its content.
          </Typography>
        </Box>

        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
          }}
        >
          <Link
            to={`/blog/${blog.slug}`}
            target="_blank"
            style={{ textDecoration: "none" }}
          >
            <Button
              variant="outlined"
              startIcon={<OpenInNew />}
            >
              View Blog
            </Button>
          </Link>

          <Link
            to={`/studio/blogs/${blog.id}/posts/new`}
            style={{ textDecoration: "none" }}
          >
            <Button
              variant="contained"
              startIcon={<Add />}
            >
              New Post
            </Button>
          </Link>
        </Box>
      </Box>

      {/* Blog Information */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          mb: 4,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              gap: 3,
            }}
          >
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Blog Overview
              </Typography>

              <Typography sx={{ color: "text.secondary", mt: 1 }}>
                {translation?.description || "No description added yet."}
              </Typography>

              <Typography
                sx={{
                  color: "text.secondary",
                  mt: 2,
                }}
              >
                Blog URL: /blog/{blog.slug}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                gap: 1,
                flexWrap: "wrap",
                alignContent: "flex-start",
              }}
            >
              <Chip label={blog.template} variant="outlined" />

              <Chip
                label={`Language: ${blog.defaultLanguage.toUpperCase()}`}
              />
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(3, 1fr)",
          },
          gap: 3,
          mb: 4,
        }}
      >
        {[
          {
            label: "Total Posts",
            value: blogPosts.length,
          },
          {
            label: "Published",
            value: publishedPosts.length,
          },
          {
            label: "Drafts",
            value: draftPosts.length,
          },
        ].map((stat) => (
          <Card
            key={stat.label}
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent>
              <Typography sx={{ color: "text.secondary" }}>
                {stat.label}
              </Typography>

              <Typography
                variant="h4"
                sx={{ fontWeight: 700, mt: 2 }}
              >
                {stat.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Management Sections */}
      <Typography
        variant="h6"
        sx={{ fontWeight: 700, mb: 3 }}
      >
        Manage Blog
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "repeat(2, 1fr)",
          },
          gap: 3,
        }}
      >
        {managementSections.map((section) => (
          <Card
            key={section.title}
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
              height: "100%",
            }}
          >
            <CardContent
              sx={{
                p: 3,
                display: "flex",
                flexDirection: "column",
                gap: 2,
                height: "100%",
              }}
            >
              <Box
                sx={{
                  color: "primary.main",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {section.icon}
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {section.title}
              </Typography>

              <Typography sx={{ color: "text.secondary" }}>
                {section.description}
              </Typography>

              <Box sx={{ mt: "auto", pt: 2 }}>
                <Link
                  to={section.link}
                  style={{ textDecoration: "none" }}
                >
                  <Button variant="outlined">
                    {section.action}
                  </Button>
                </Link>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
}

export default StudioBlogManagementPage;