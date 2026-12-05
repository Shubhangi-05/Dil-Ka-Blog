
import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
  Button,
} from "@mui/material";

import {
  BookOutlined,
  ArticleOutlined,
  PublishOutlined,
  DraftsOutlined,
  Add,
} from "@mui/icons-material";

import { Link } from "react-router-dom";
import { initializePosts, postService } from "../services/postService";
import { mockBlogs } from "../../blog/data/mockBlogs";
import type { Post } from "../../blog/types/post.types";

function StudioDashboardPage() {
  // Temporary mock user until authentication is implemented.
  const currentUserId = "user_101";

  const userBlogs = mockBlogs.filter(
    (blog) => blog.ownerId === currentUserId
  );

  const userBlogIds = userBlogs.map((blog) => blog.id);

  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    initializePosts();

    const loadedPosts = userBlogIds.flatMap((blogId) =>
      postService.getByBlogId(blogId)
    );

    setPosts(loadedPosts);
  }, []);

  const userPosts = posts.filter((post) =>
    userBlogIds.includes(post.blogId)
  );

  const publishedPosts = userPosts.filter(
    (post) => post.status === "published"
  );

  const draftPosts = userPosts.filter(
    (post) => post.status === "draft"
  );

  const recentPosts = [...userPosts]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() -
        new Date(a.updatedAt).getTime()
    )
    .slice(0, 5);

  const stats = [
    {
      label: "My Blogs",
      value: userBlogs.length,
      icon: <BookOutlined />,
    },
    {
      label: "Total Posts",
      value: userPosts.length,
      icon: <ArticleOutlined />,
    },
    {
      label: "Published",
      value: publishedPosts.length,
      icon: <PublishOutlined />,
    },
    {
      label: "Drafts",
      value: draftPosts.length,
      icon: <DraftsOutlined />,
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      {/* Header */}
      <Stack sx={{
        direction: { xs: "column", sm: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", sm: "center" },
        spacing: 2,
        mb: 4
      }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Dashboard
          </Typography>

          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            Manage your blogs and writing.
          </Typography>
        </Box>

        <Link to="/studio/blogs/new" style={{ textDecoration: "none" }}>
          <Button variant="contained" startIcon={<Add />}>
            Create Blog
          </Button>
        </Link>
      </Stack>

      {/* Statistics */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            md: "repeat(4, 1fr)",
          },
          gap: 3,
          mb: 4,
        }}
      >
        {stats.map((stat) => (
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
              <Stack sx={{
                direction: "row",
                justifyContent: "space-between",
                alignItems: "center"
              }}
              >
                <Typography color="text.secondary">
                  {stat.label}
                </Typography>

                <Box sx={{ color: "primary.main" }}>
                  {stat.icon}
                </Box>
              </Stack>

              <Typography variant="h4" sx={{ fontWeight: 700, mt: 2 }}>
                {stat.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* My Blogs */}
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
          <Stack sx={{
            direction: "row",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3
          }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              My Blogs
            </Typography>

            <Link to="/studio/blogs" style={{ textDecoration: "none" }}>
              <Button size="small">View all</Button>
            </Link>
          </Stack>

          {userBlogs.length === 0 ? (
            <Typography color="text.secondary">
              You haven't created a blog yet.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {userBlogs.map((blog) => {
                const blogPosts = userPosts.filter(
                  (post) => post.blogId === blog.id
                );

                const blogTranslation = blog.translations.find(
                  (translation) =>
                    translation.language === blog.defaultLanguage
                );

                return (
                  <Box
                    key={blog.id}
                    sx={{
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      p: 2,
                    }}
                  >
                    <Stack sx={{
                      direction: { xs: "column", sm: "row" },
                      justifyContent: "space-between",
                      spacing: 2
                    }}
                    >
                      <Box>
                        <Typography sx={{ fontWeight: 600 }}>
                          {blogTranslation?.name ?? blog.slug}
                        </Typography>

                        <Typography sx={{
                          variant: "body2",
                          color: "text.secondary",
                          mt: 0.5
                        }}
                        >
                          {blog.slug}
                        </Typography>

                        <Stack sx={{
                          direction: "row",
                          spacing: 1,
                          mt: 1.5,
                          flexWrap: "wrap"
                        }}
                        >
                          <Chip
                            label={blog.template}
                            size="small"
                            variant="outlined"
                          />

                          <Chip
                            label={`${blogPosts.length} posts`}
                            size="small"
                          />
                        </Stack>
                      </Box>

                      <Stack sx={{
                        direction: "row",
                        spacing: 1,
                        alignItems: "center"
                      }}
                      >
                        <Link
                          to={`/blog/${blog.slug}`}
                          target="_blank"
                          style={{ textDecoration: "none" }}
                        >
                          <Button size="small">View blog</Button>
                        </Link>

                        <Link
                          to={`/studio/blogs/${blog.id}`}
                          style={{ textDecoration: "none" }}
                        >
                          <Button size="small" variant="outlined">
                            Manage
                          </Button>
                        </Link>
                      </Stack>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Recent Posts */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack sx={{
            direction: "row",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3
          }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Recent Posts
            </Typography>

            <Link to="/studio/posts" style={{ textDecoration: "none" }}>
              <Button size="small">View all</Button>
            </Link>
          </Stack>

          {recentPosts.length === 0 ? (
            <Typography color="text.secondary">
              No posts yet. Start writing!
            </Typography>
          ) : (
            <Stack spacing={2}>
              {recentPosts.map((post) => {
                const blog = userBlogs.find(
                  (item) => item.id === post.blogId
                );

                const translation = post.translations.find(
                  (item) => item.language === post.defaultLanguage
                );

                return (
                  <Box
                    key={post.id}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 2,
                      flexWrap: "wrap",
                      borderBottom: "1px solid",
                      borderColor: "divider",
                      pb: 2,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>
                        {translation?.title ?? post.slug}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        {blog?.slug ?? "Unknown blog"}
                      </Typography>
                    </Box>

                    <Chip
                      label={post.status}
                      color={
                        post.status === "published"
                          ? "success"
                          : "default"
                      }
                      size="small"
                    />

                    <Link
                      to={`/studio/blogs/${post.blogId}/posts/${post.id}/edit`}
                      style={{ textDecoration: "none" }}
                    >
                      <Button size="small">Edit</Button>
                    </Link>
                  </Box>
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Box >
  );
}

export default StudioDashboardPage;
