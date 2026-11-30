import {
  Box,
  Card,
  CardContent,
  Chip,
  Typography,
  Button,
  TextField,
  MenuItem,
} from "@mui/material";

import {
  Add,
  Search,
  ArticleOutlined,
  OpenInNew,
  SettingsOutlined,
} from "@mui/icons-material";

import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

import type { Blog } from "../../blog/types/blog.types";
import type { Post } from "../../blog/types/post.types";

import { blogService } from "../services/blogService";
import { postService, initializePosts } from "../services/postService";

function StudioBlogsPage() {
  // Temporary mock user until authentication is implemented.
  const currentUserId = "user_101";

  const [userBlogs, setUserBlogs] = useState<Blog[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("all");

  useEffect(() => {
    initializePosts();

    const loadedBlogs = blogService.getByUserId(currentUserId);
    setUserBlogs(loadedBlogs);

    const loadedPosts = loadedBlogs.flatMap((blog) =>
      postService.getByBlogId(blog.id)
    );

    setPosts(loadedPosts);
  }, []);

  const filteredBlogs = userBlogs.filter((blog) => {
    const translation = blog.translations.find(
      (item) => item.language === blog.defaultLanguage
    );

    const blogName = translation?.name ?? blog.slug;

    const matchesSearch =
      blogName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      blog.slug.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTemplate =
      selectedTemplate === "all" ||
      blog.template === selectedTemplate;

    return matchesSearch && matchesTemplate;
  });

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      {/* Page Header */}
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
            My Blogs
          </Typography>

          <Typography
            sx={{ color: "text.secondary", mt: 1 }}
          >
            Manage your blogs, templates and content.
          </Typography>
        </Box>

        <Link
          to="/studio/blogs/new"
          style={{ textDecoration: "none" }}
        >
          <Button variant="contained" startIcon={<Add />}>
            Create Blog
          </Button>
        </Link>
      </Box>

      {/* Filters */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          mb: 4,
        }}
      >
        <TextField
          fullWidth
          placeholder="Search blogs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <Search sx={{ mr: 1, color: "text.secondary" }} />
              ),
            },
          }}
        />

        <TextField
          select
          value={selectedTemplate}
          onChange={(e) => setSelectedTemplate(e.target.value)}
          sx={{ minWidth: { sm: 200 } }}
          label="Template"
        >
          <MenuItem value="all">All Templates</MenuItem>
          <MenuItem value="poetry">Poetry</MenuItem>
          <MenuItem value="technical">Technical</MenuItem>
          <MenuItem value="journal">Journal</MenuItem>
        </TextField>
      </Box>

      {/* Blog Count */}
      <Typography
        sx={{ color: "text.secondary", mb: 2 }}
      >
        {filteredBlogs.length}{" "}
        {filteredBlogs.length === 1 ? "blog" : "blogs"}
      </Typography>

      {/* Blog List */}
      {filteredBlogs.length === 0 ? (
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
            <ArticleOutlined
              sx={{ fontSize: 48, color: "text.secondary" }}
            />

            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              No blogs found
            </Typography>

            <Typography sx={{ color: "text.secondary" }}>
              Try changing your search or create a new blog.
            </Typography>

            <Link
              to="/studio/blogs/new"
              style={{ textDecoration: "none" }}
            >
              <Button variant="contained" startIcon={<Add />}>
                Create Blog
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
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
          {filteredBlogs.map((blog) => {
            const blogTranslation = blog.translations.find(
              (item) => item.language === blog.defaultLanguage
            );

            const blogPosts = posts.filter(
              (post) => post.blogId === blog.id
            );

            const publishedPosts = blogPosts.filter(
              (post) => post.status === "published"
            );

            return (
              <Card
                key={blog.id}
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
                    gap: 3,
                  }}
                >
                  {/* Blog Information */}
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 700 }}
                    >
                      {blogTranslation?.name ?? blog.slug}
                    </Typography>

                    <Typography
                      sx={{
                        color: "text.secondary",
                        mt: 0.5,
                      }}
                    >
                      /blog/{blog.slug}
                    </Typography>

                    {blogTranslation?.description && (
                      <Typography
                        sx={{
                          color: "text.secondary",
                          mt: 2,
                        }}
                      >
                        {blogTranslation.description}
                      </Typography>
                    )}
                  </Box>

                  {/* Blog Metadata */}
                  <Box
                    sx={{
                      display: "flex",
                      gap: 1,
                      flexWrap: "wrap",
                    }}
                  >
                    <Chip
                      label={blog.template}
                      variant="outlined"
                    />

                    <Chip
                      label={`${blogPosts.length} posts`}
                    />

                    <Chip
                      label={`${publishedPosts.length} published`}
                      color="success"
                      variant="outlined"
                    />
                  </Box>

                  {/* Actions */}
                  <Box
                    sx={{
                      display: "flex",
                      gap: 1,
                      flexWrap: "wrap",
                      mt: "auto",
                    }}
                  >
                    <Link
                      to={`/blog/${blog.slug}`}
                      target="_blank"
                      style={{ textDecoration: "none" }}
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<OpenInNew />}
                      >
                        View Blog
                      </Button>
                    </Link>

                    <Link
                      to={`/studio/blogs/${blog.id}`}
                      style={{ textDecoration: "none" }}
                    >
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<SettingsOutlined />}
                      >
                        Manage
                      </Button>
                    </Link>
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

export default StudioBlogsPage;