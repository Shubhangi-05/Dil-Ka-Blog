
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  TextField,
  MenuItem,
} from "@mui/material";

import {
  Add,
  EditOutlined,
  OpenInNew,
  ArrowBack,
} from "@mui/icons-material";

import { Link, useParams, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import { blogService } from "../services/blogService";
import type { Post } from "../../blog/types/post.types";
import { postService, initializePosts } from "../services/postService";

function StudioBlogPostsPage() {
  const { id } = useParams<{ id: string }>();

  const blog = id ? blogService.getById(id) : undefined;

  const [posts, setPosts] = useState<Post[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  useEffect(() => {
    initializePosts();

    if (blog) {
      setPosts(postService.getByBlogId(blog.id));
    }
  }, [blog]);

  if (!blog) {
    return <Navigate to="/404" replace />;
  }

  const blogPosts = posts
    .filter((post) => post.blogId === blog.id)
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() -
        new Date(a.updatedAt).getTime()
    );

  const filteredPosts = blogPosts.filter((post) => {
    const translation = post.translations.find(
      (item) => item.language === post.defaultLanguage
    );

    const title = translation?.title ?? post.slug;

    const matchesSearch =
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.tags.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesStatus =
      selectedStatus === "all" ||
      post.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  const publishedCount = blogPosts.filter(
    (post) => post.status === "published"
  ).length;

  const draftCount = blogPosts.filter(
    (post) => post.status === "draft"
  ).length;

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
          <Link
            to={`/studio/blogs/${blog.id}`}
            style={{ textDecoration: "none" }}
          >
            <Button startIcon={<ArrowBack />} sx={{ mb: 2 }}>
              Back to Blog
            </Button>
          </Link>

          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Posts
          </Typography>

          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            Manage posts for {blog.slug}.
          </Typography>
        </Box>

        <Link
          to={`/studio/blogs/${blog.id}/posts/new`}
          style={{ textDecoration: "none" }}
        >
          <Button variant="contained" startIcon={<Add />}>
            New Post
          </Button>
        </Link>
      </Box>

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
          { label: "Total Posts", value: blogPosts.length },
          { label: "Published", value: publishedCount },
          { label: "Drafts", value: draftCount },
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

      {/* Filters */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          mb: 3,
        }}
      >
        <TextField
          fullWidth
          placeholder="Search posts by title or tag..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <TextField
          select
          label="Status"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          sx={{ minWidth: { sm: 200 } }}
        >
          <MenuItem value="all">All Posts</MenuItem>
          <MenuItem value="published">Published</MenuItem>
          <MenuItem value="draft">Drafts</MenuItem>
        </TextField>
      </Box>

      <Typography sx={{ color: "text.secondary", mb: 2 }}>
        {filteredPosts.length}{" "}
        {filteredPosts.length === 1 ? "post" : "posts"}
      </Typography>

      {/* Posts List */}
      {filteredPosts.length === 0 ? (
        <Card
          elevation={0}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
          }}
        >
          <CardContent
            sx={{
              p: 5,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: 2,
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              No posts found
            </Typography>

            <Typography sx={{ color: "text.secondary" }}>
              Try changing your filters or start writing a new post.
            </Typography>

            <Link
              to={`/studio/blogs/${blog.id}/posts/new`}
              style={{ textDecoration: "none" }}
            >
              <Button variant="contained" startIcon={<Add />}>
                Create Post
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {filteredPosts.map((post) => {
            const translation = post.translations.find(
              (item) => item.language === post.defaultLanguage
            );

            return (
              <Card
                key={post.id}
                elevation={0}
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                }}
              >
                <CardContent
                  sx={{
                    p: 3,
                    display: "flex",
                    flexDirection: { xs: "column", md: "row" },
                    justifyContent: "space-between",
                    alignItems: { xs: "flex-start", md: "center" },
                    gap: 3,
                  }}
                >
                  {/* Post Details */}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 600,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {translation?.title ?? post.slug}
                    </Typography>

                    <Typography
                      sx={{
                        color: "text.secondary",
                        mt: 1,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {post.slug}
                    </Typography>

                    {translation?.excerpt && (
                      <Typography
                        sx={{
                          color: "text.secondary",
                          mt: 1,
                        }}
                      >
                        {translation.excerpt}
                      </Typography>
                    )}

                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 1,
                        mt: 2,
                      }}
                    >
                      {post.tags.map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          size="small"
                          variant="outlined"
                        />
                      ))}

                      {post.isFeatured && (
                        <Chip
                          label="Featured"
                          size="small"
                          color="warning"
                        />
                      )}
                    </Box>
                  </Box>

                  {/* Status and Actions */}
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: { xs: "column", sm: "row" },
                      alignItems: { xs: "flex-start", sm: "center" },
                      gap: 2,
                    }}
                  >
                    <Chip
                      label={post.status}
                      color={
                        post.status === "published"
                          ? "success"
                          : "default"
                      }
                    />

                    <Link
                      to={`/studio/blogs/${blog.id}/posts/${post.id}/edit`}
                      style={{ textDecoration: "none" }}
                    >
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<EditOutlined />}
                      >
                        Edit
                      </Button>
                    </Link>

                    {post.status === "published" && (
                      <Link
                        to={`/blog/${blog.slug}/posts/${post.slug}`}
                        target="_blank"
                        style={{ textDecoration: "none" }}
                      >
                        <Button
                          size="small"
                          startIcon={<OpenInNew />}
                        >
                          View
                        </Button>
                      </Link>
                    )}
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

export default StudioBlogPostsPage;