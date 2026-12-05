import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  MenuItem,
  Chip,
  Switch,
  FormControlLabel,
  Divider,
  CircularProgress,
} from "@mui/material";

import {
  ArrowBack,
  SaveOutlined,
  PublishOutlined,
  Translate,
} from "@mui/icons-material";

import {
  Link,
  useNavigate,
  useParams,
  Navigate,
} from "react-router-dom";

import { useEffect, useState } from "react";

import type { Post, PostStatus } from "../../blog/types/post.types";
import type { PostTranslation } from "../../blog/types/translation.types";
import RichTextEditor from "../components/RichTextEditor";
import { postService, initializePosts } from "../services/postService";
import { blogService } from "../services/blogService";

function StudioPostEditorPage() {
  const { id, postId } = useParams<{ id: string; postId?: string }>();
  const navigate = useNavigate();

  const blog = id ? blogService.getById(id) : undefined;
  const isEditing = Boolean(postId);

  const [loading, setLoading] = useState(true);
  const [existingPost, setExistingPost] = useState<Post | undefined>();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<PostStatus>("draft");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  // Initialize storage and load existing post
  useEffect(() => {
    initializePosts();

    if (!blog || !postId) {
      setLoading(false);
      return;
    }

    const post = postService.getByBlogAndId(blog.id, postId);

    if (post) {
      setExistingPost(post);

      const translation = post.translations.find(
        (item) => item.language === post.defaultLanguage
      );

      setTitle(translation?.title ?? "");
      setSlug(post.slug);
      setExcerpt(translation?.excerpt ?? "");
      setContent(translation?.content ?? "");
      setTagsInput(post.tags.join(", "));
      setCoverImageUrl(post.coverImageUrl ?? "");
      setIsFeatured(post.isFeatured ?? false);
      setStatus(post.status);
      setSlugManuallyEdited(true);
    }

    setLoading(false);
  }, [id, postId]);

  // Generate a URL-friendly slug
  const generateSlug = (value: string) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

  // Handle title changes
  const handleTitleChange = (value: string) => {
    setTitle(value);

    if (!slugManuallyEdited) {
      setSlug(generateSlug(value));
    }
  };

  // Handle manual slug changes
  const handleSlugChange = (value: string) => {
    setSlugManuallyEdited(true);
    setSlug(generateSlug(value));
  };

  // Save post
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!blog) return;

    if (!title.trim() || !slug.trim() || !content.trim()) {
      alert("Please fill in the title, slug and content.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const now = new Date().toISOString();

    try {
      if (isEditing && existingPost) {
        const existingTranslation = existingPost.translations.find(
          (translation) => translation.language === blog.defaultLanguage
        );

        const updatedTranslation: PostTranslation = {
          id: existingTranslation?.id ?? crypto.randomUUID(),
          postId: existingPost.id,
          language: blog.defaultLanguage,
          title: title.trim(),
          excerpt: excerpt.trim(),
          content,

          status: status === "published" ? "published" : "draft",
          source: existingTranslation?.source ?? "original",

          approvedAt:
            status === "published"
              ? existingTranslation?.approvedAt ?? now
              : null,

          createdAt: existingTranslation?.createdAt ?? now,
          updatedAt: now,
        };

        const updatedTranslations: PostTranslation[] = [
          ...existingPost.translations.filter(
            (translation) =>
              translation.language !== blog.defaultLanguage
          ),
          updatedTranslation,
        ];

        postService.update(existingPost.id, {
          slug: slug.trim(),
          tags,
          coverImageUrl: coverImageUrl.trim() || undefined,
          isFeatured,
          status,
          translations: updatedTranslations,
          publishedAt:
            status === "published"
              ? existingPost.publishedAt ?? now
              : null,
          updatedAt: now,
        });
      } else {
        const newPostId = crypto.randomUUID();

        const newPost: Post = {
          id: newPostId,
          blogId: blog.id,
          slug: slug.trim(),
          tags,
          coverImageUrl: coverImageUrl.trim() || undefined,
          isFeatured,
          status,
          defaultLanguage: blog.defaultLanguage,
          translations: [
            {
              id: crypto.randomUUID(),
              postId: newPostId,
              language: blog.defaultLanguage,
              title: title.trim(),
              excerpt: excerpt.trim(),
              content,
              status: status === "published" ? "published" : "draft",
              source: "original",
              approvedAt: status === "published" ? now : null,
              createdAt: now,
              updatedAt: now,
            },
          ],
          publishedAt: status === "published" ? now : null,
          createdAt: now,
          updatedAt: now,
        };

        postService.create(newPost);
      }

      navigate(`/studio/blogs/${blog.id}/posts`);
    } catch (error) {
      console.error("Failed to save post:", error);
      alert("Something went wrong while saving your post.");
    }
  };

  // Hooks are above all conditional returns
  if (!blog) {
    return <Navigate to="/404" replace />;
  }

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "50vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (isEditing && !existingPost) {
    return <Navigate to="/404" replace />;
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", pb: 4 }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Button
            component={Link}
            to={`/studio/blogs/${blog.id}/posts`}
            startIcon={<ArrowBack />}
            sx={{ mb: 1 }}
          >
            Back to Posts
          </Button>

          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {isEditing ? "Edit Post" : "Create Post"}
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {blog.slug}
          </Typography>
        </Box>
      </Box>

      {/* Editor Form */}
      <Box component="form" onSubmit={handleSubmit}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 1fr) 320px",
            },
            gap: 3,
            alignItems: "start",
          }}
        >
          {/* Main Content */}
          <Card>
            <CardContent
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 3,
              }}
            >
              <TextField
                fullWidth
                label="Post Title"
                placeholder="Enter your post title"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                required
              />

              <TextField
                fullWidth
                label="Post Slug"
                placeholder="your-post-slug"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                required
                helperText="The URL of your post"
              />

              <TextField
                fullWidth
                label="Excerpt"
                placeholder="A short description of your post"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                multiline
                minRows={3}
              />

              <Divider />

              <Box>
                <Typography
                  variant="subtitle1"
                  sx={{
                    fontWeight: 600,
                    mb: 1.5,
                  }}
                >
                  Content
                </Typography>

                <RichTextEditor
                  value={content}
                  onChange={setContent}
                />
              </Box>
            </CardContent>
          </Card>

          {/* Sidebar */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {/* Publish Settings */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Post Settings
                </Typography>

                <TextField
                  fullWidth
                  select
                  label="Status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as PostStatus)
                  }
                  sx={{ mb: 2 }}
                >
                  <MenuItem value="draft">Draft</MenuItem>
                  <MenuItem value="published">Published</MenuItem>
                </TextField>

                <FormControlLabel
                  control={
                    <Switch
                      checked={isFeatured}
                      onChange={(e) =>
                        setIsFeatured(e.target.checked)
                      }
                    />
                  }
                  label="Featured Post"
                />

                <Divider sx={{ my: 2 }} />

                <Button
                  fullWidth
                  type="submit"
                  variant="contained"
                  size="large"
                  startIcon={
                    status === "published" ? (
                      <PublishOutlined />
                    ) : (
                      <SaveOutlined />
                    )
                  }
                >
                  {status === "published"
                    ? isEditing
                      ? "Update & Publish"
                      : "Publish Post"
                    : isEditing
                      ? "Save Changes"
                      : "Save Draft"}
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  sx={{ mt: 1 }}
                  onClick={() =>
                    navigate(`/studio/blogs/${blog.id}/posts`)
                  }
                >
                  Cancel
                </Button>
                {isEditing && existingPost && (
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Translate />}
                    sx={{ mt: 1 }}
                    onClick={() =>
                      navigate(
                        `/studio/blogs/${blog.id}/posts/${existingPost.id}/translations`
                      )
                    }
                  >
                    Manage Translations
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Tags */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Tags
                </Typography>

                <TextField
                  fullWidth
                  label="Tags"
                  placeholder="react, frontend, tutorial"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  helperText="Separate tags with commas"
                />

                {tagsInput.trim() && (
                  <Box
                    sx={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 1,
                      mt: 2,
                    }}
                  >
                    {tagsInput
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean)
                      .map((tag, index) => (
                        <Chip
                          key={`${tag}-${index}`}
                          label={tag}
                          size="small"
                        />
                      ))}
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Cover Image */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Cover Image
                </Typography>

                <TextField
                  fullWidth
                  label="Image URL"
                  placeholder="https://example.com/image.jpg"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                />

                {coverImageUrl.trim() && (
                  <Box sx={{ mt: 2 }}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 1 }}
                    >
                      Preview
                    </Typography>

                    <Box
                      component="img"
                      src={coverImageUrl}
                      alt="Cover preview"
                      sx={{
                        width: "100%",
                        maxHeight: 220,
                        objectFit: "cover",
                        borderRadius: 2,
                      }}
                    />
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default StudioPostEditorPage;