
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Stack,
  Divider,
  Alert,
  Chip,
} from "@mui/material";

import {
  ArrowBack,
  Save,
  Publish,
  DeleteOutlined,
  Translate,
} from "@mui/icons-material";

import {
  Link,
  Navigate,
  useParams,
} from "react-router-dom";

import { useEffect, useState } from "react";

import type { Post } from "../../blog/types/post.types";
import type {
  PostTranslation,
  SupportedLanguage,
} from "../../blog/types/translation.types";

import { postService, initializePosts } from "../services/postService";
import { postTranslationService } from "../services/postTranslationService";
import { blogService } from "../services/blogService";
import RichTextEditor from "../components/RichTextEditor";

function StudioPostTranslationsPage() {
  const { id, postId } = useParams<{
    id: string;
    postId: string;
  }>();

  const [post, setPost] = useState<Post | null>(null);
  const [translation, setTranslation] =
    useState<PostTranslation | null>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    initializePosts();

    if (!id || !postId) {
      setLoading(false);
      return;
    }

    const blog = blogService.getById(id);

    if (!blog) {
      setLoading(false);
      return;
    }

    const loadedPost = postService.getByBlogAndId(id, postId);

    if (!loadedPost) {
      setLoading(false);
      return;
    }

    setPost(loadedPost);

    const alternateTranslation = loadedPost.translations.find(
      (item) => item.language !== loadedPost.defaultLanguage
    );

    if (alternateTranslation) {
      setTranslation(alternateTranslation);
      setTitle(alternateTranslation.title);
      setExcerpt(alternateTranslation.excerpt);
      setContent(alternateTranslation.content);
    }

    setLoading(false);
  }, [id, postId]);

  if (loading) {
    return null;
  }

  if (!post || !id) {
    return <Navigate to="/404" replace />;
  }

  const alternateLanguage: SupportedLanguage =
    post.defaultLanguage === "en" ? "hi" : "en";

  const languageName =
    alternateLanguage === "hi" ? "Hindi" : "English";

  const defaultTranslation = post.translations.find(
    (item) => item.language === post.defaultLanguage
  );

  const isPublished =
    translation?.status === "published" &&
    translation.approvedAt !== null;

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleAddTranslation = () => {
    if (translation) return;

    const now = new Date().toISOString();

    const newTranslation: PostTranslation = {
      id: crypto.randomUUID(),
      postId: post.id,
      language: alternateLanguage,
      title: "",
      excerpt: "",
      content: "",
      status: "draft",
      source: "manual",
      approvedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    try {
      postTranslationService.save(post.id, newTranslation);

      setTranslation(newTranslation);
      setSuccess(`${languageName} translation added.`);
      setError("");
    } catch (err) {
      console.error("Failed to add translation:", err);
      setError("Unable to add translation.");
    }
  };

  const handleSave = (publish: boolean) => {
    if (!translation) return;

    resetMessages();

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }

    const now = new Date().toISOString();

    const updatedTranslation: PostTranslation = {
      ...translation,
      title: title.trim(),
      excerpt: excerpt.trim(),
      content,
      status: publish ? "published" : "draft",
      source: "manual",
      approvedAt: publish
        ? translation.approvedAt ?? now
        : null,
      updatedAt: now,
    };

    try {
      postTranslationService.save(post.id, updatedTranslation);

      setTranslation(updatedTranslation);

      setSuccess(
        publish
          ? `${languageName} translation published successfully.`
          : `${languageName} translation saved as draft.`
      );
    } catch (err) {
      console.error("Failed to save translation:", err);
      setError("Unable to save translation.");
    }
  };

  const handleRemove = () => {
    if (!translation) return;

    const confirmed = window.confirm(
      `Are you sure you want to remove the ${languageName} translation?`
    );

    if (!confirmed) return;

    try {
      postTranslationService.remove(post.id, alternateLanguage);

      setTranslation(null);
      setTitle("");
      setExcerpt("");
      setContent("");
      setSuccess(`${languageName} translation removed.`);
      setError("");
    } catch (err) {
      console.error("Failed to remove translation:", err);
      setError("Unable to remove translation.");
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", pb: 4 }}>
      <Stack sx={{
        direction: { xs: "column", sm: "row" },
        alignItems: { xs: "flex-start", sm: "center" },
        spacing: 2,
        mb: 4
      }}
      >
        <Button
          component={Link}
          to={`/studio/blogs/${id}/posts`}
          startIcon={<ArrowBack />}
          variant="outlined"
        >
          Back to Posts
        </Button>

        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Post Translations
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Manage translated versions of this post.
          </Typography>
        </Box>
      </Stack>

      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Original Post
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Typography sx={{ fontWeight: 600 }}>
            {defaultTranslation?.title || "Untitled"}
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {post.defaultLanguage === "en" ? "English" : "Hindi"}
          </Typography>
        </CardContent>
      </Card>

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
            direction: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            spacing: 2
          }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Additional Language
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Create and manage the {languageName} version of this post.
              </Typography>
            </Box>

            {!translation && (
              <Button
                variant="contained"
                startIcon={<Translate />}
                onClick={handleAddTranslation}
              >
                Add {languageName}
              </Button>
            )}
          </Stack>

          <Divider sx={{ my: 3 }} />

          {!translation ? (
            <Box sx={{ textAlign: "center", py: 5 }}>
              <Translate
                sx={{
                  fontSize: 42,
                  color: "text.secondary",
                  mb: 1,
                }}
              />

              <Typography variant="h6">
                No additional translation
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Add a {languageName} version to make this post available
                in another language.
              </Typography>
            </Box>
          ) : (
            <>
              <Stack sx={{
                direction: "row",
                justifyContent:"space-between",
                alignItems: "center",
                mb: 3
              }}
              >
                <Chip
                  label={languageName}
                  color="primary"
                  icon={<Translate />}
                />

                <Chip
                  label={isPublished ? "Published" : "Draft"}
                  color={isPublished ? "success" : "warning"}
                />
              </Stack>

              <Stack spacing={3}>
                <TextField
                  fullWidth
                  required
                  label={`Post Title (${languageName})`}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    resetMessages();
                  }}
                />

                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label={`Excerpt (${languageName})`}
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    resetMessages();
                  }}
                />

                <Box>
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, mb: 1.5 }}
                  >
                    Content ({languageName})
                  </Typography>

                  <RichTextEditor
                    value={content}
                    onChange={(value) => {
                      setContent(value);
                      resetMessages();
                    }}
                  />
                </Box>

                <Alert severity="info">
                  Readers selecting {languageName} will see this version
                  only after it is published. Until then, the post will
                  fall back to its default language.
                </Alert>
              </Stack>
            </>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 3 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mt: 3 }}>
              {success}
            </Alert>
          )}

          {translation && (
            <>
              <Divider sx={{ my: 3 }} />

              <Stack sx={{
                direction: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                spacing: 2
              }}
              >
                <Button
                  color="error"
                  variant="outlined"
                  startIcon={<DeleteOutlined />}
                  onClick={handleRemove}
                >
                  Remove Translation
                </Button>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={2}
                >
                  <Button
                    variant="outlined"
                    startIcon={<Save />}
                    onClick={() => handleSave(false)}
                  >
                    Save Draft
                  </Button>

                  <Button
                    variant="contained"
                    startIcon={<Publish />}
                    disabled={!title.trim() || !content.trim()}
                    onClick={() => handleSave(true)}
                  >
                    Publish Translation
                  </Button>
                </Stack>
              </Stack>
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

export default StudioPostTranslationsPage;
