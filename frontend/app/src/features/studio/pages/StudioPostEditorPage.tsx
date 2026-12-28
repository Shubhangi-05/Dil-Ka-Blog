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
  Alert,
} from "@mui/material";

import {
  ArrowBack,
  SaveOutlined,
  PublishOutlined,
  Translate,
} from "@mui/icons-material";

import { Link, useNavigate } from "react-router-dom";

import { useEffect, useState } from "react";

import type { Post, PostStatus } from "../../blog/types/post.types";
import type { Blog } from "../../blog/types/blog.types";
import RichTextEditor from "../components/RichTextEditor";
import { api, client, slugify } from "../../../app/api";
import RichContent from "../../blog/components/RichContent";

function StudioPostEditorPage({
  blog,
  existingPost,
}: {
  blog: Blog;
  existingPost?: Post;
}) {
  const [history, setHistory] = useState<
    { id: string; savedAt: string; snapshot: Post }[]
  >([]);
  const navigate = useNavigate();
  const isEditing = !!existingPost;
  const original = existingPost?.translations.find(
    (t) => t.language === existingPost.defaultLanguage,
  );
  const initial = {
    title: original?.title ?? "",
    slug: existingPost?.slug ?? "",
    excerpt: original?.excerpt ?? "",
    content: original?.content ?? "",
    tagsInput: existingPost?.tags.join(", ") ?? "",
    coverImageUrl: existingPost?.coverImageUrl ?? "",
    isFeatured: existingPost?.isFeatured ?? false,
    status: existingPost?.status ?? "draft",
  };
  const key = [
    "dkb-recovery",
    blog.ownerId,
    blog.id,
    existingPost?.id ?? "new",
  ].join("/");
  const [recovery, setRecovery] = useState<typeof initial | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  });
  const [draft, setDraft] = useState(initial);
  const {
    title,
    slug,
    excerpt,
    content,
    tagsInput,
    coverImageUrl,
    isFeatured,
    status,
  } = draft;
  const [edited, setEdited] = useState(isEditing);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [saved, setSaved] = useState("");
  const update = (fields: Partial<typeof initial>) =>
    setDraft((previous) => ({ ...previous, ...fields }));
  const handleTitleChange = (title: string) =>
    update(edited ? { title } : { title, slug: slugify(title) });
  const handleSlugChange = (slug: string) => {
    setEdited(true);
    update({ slug: slugify(slug) });
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useEffect(() => {
    if (!dirty || recovery || busy) return;
    const save = () => {
      try {
        localStorage.setItem(key, JSON.stringify(draft));
        setSaved("Recovery copy saved on this device");
      } catch {
        setSaved("Device storage unavailable");
      }
    };
    const timer = setTimeout(save, 650);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [key, draft, dirty, recovery, busy]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !slug || !content.trim() || content === "<p></p>") {
      setError("Add a title, slug and content.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(
        existingPost
          ? "/posts/" + existingPost.id
          : "/blogs/" + blog.id + "/posts",
        isEditing ? "PATCH" : "POST",
        {
          title: title.trim(),
          slug,
          excerpt,
          content,
          tags: tagsInput
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          is_featured: isFeatured,
          cover_image_url: coverImageUrl.trim() || null,
          status,
          ...(!existingPost && { default_language: blog.defaultLanguage }),
        },
      );
      localStorage.removeItem(key);
      await client.invalidateQueries();
      navigate("/studio/blogs/" + blog.id + "/posts");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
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

      {error && <Alert severity="error">{error}</Alert>}
      {recovery && (
        <Alert severity="warning">
          Unsaved local copy found.{" "}
          <Button
            onClick={() => {
              setDraft(recovery);
              setEdited(true);
              setRecovery(null);
            }}
          >
            Restore
          </Button>
          <Button
            onClick={() => {
              localStorage.removeItem(key);
              setRecovery(null);
            }}
          >
            Discard
          </Button>
        </Alert>
      )}
      <Typography variant="caption">{saved}</Typography>
      {existingPost && (
        <Button
          onClick={async () => {
            try {
              const result = await api<typeof history>(
                "/posts/" + existingPost.id + "/revisions",
              );
              setHistory(result);
              setSaved(
                result.length
                  ? "Select a revision to load into the editor. Save to apply."
                  : "No previous versions yet.",
              );
            } catch (err) {
              setError((err as Error).message);
            }
          }}
        >
          Revision history
        </Button>
      )}
      {history.map(({ snapshot: p, savedAt, id }) => (
        <Button
          key={id}
          onClick={() => {
            const t = p.translations.find(
              (t) => t.language === p.defaultLanguage,
            )!;
            setDraft({
              title: t.title,
              content: t.content,
              excerpt: t.excerpt,
              slug: p.slug,
              isFeatured: p.isFeatured,
              coverImageUrl: p.coverImageUrl ?? "",
              tagsInput: p.tags.join(", "),
              status,
            });
            setHistory([]);
          }}
        >
          {new Date(savedAt).toLocaleString()}
        </Button>
      ))}
      <Button onClick={() => setPreview(!preview)}>
        {preview ? "Continue editing" : "Preview"}
      </Button>
      {preview ? (
        <Card>
          <CardContent>
            <Typography variant="h3">{title}</Typography>
            <RichContent content={content} />
          </CardContent>
        </Card>
      ) : (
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
                  onChange={(e) => update({ excerpt: e.target.value })}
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
                    onTitle={handleTitleChange}
                    onExcerpt={(excerpt) => update({ excerpt })}
                    value={content}
                    onChange={(value) => update({ content: value })}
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
                      update({ status: e.target.value as PostStatus })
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
                          update({ isFeatured: e.target.checked })
                        }
                      />
                    }
                    label="Featured Post"
                  />

                  <Divider sx={{ my: 2 }} />

                  <Button
                    fullWidth
                    type="submit"
                    disabled={busy || !!recovery}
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
                    onClick={() => navigate(`/studio/blogs/${blog.id}/posts`)}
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
                          `/studio/blogs/${blog.id}/posts/${existingPost.id}/translations`,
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
                    onChange={(e) => update({ tagsInput: e.target.value })}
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
                    onChange={(e) => update({ coverImageUrl: e.target.value })}
                  />

                  <Button component="label" disabled={busy}>
                    Upload cover image
                    <input
                      type="file"
                      hidden
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const form = new FormData();
                        form.append("file", file);
                        e.target.value = "";
                        setBusy(true);
                        try {
                          const result = await api<{ url: string }>(
                            "/media",
                            "POST",
                            form,
                          );
                          update({ coverImageUrl: result.url });
                        } catch (err) {
                          setError((err as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    />
                  </Button>
                  <Typography variant="caption" sx={{ display: "block" }}>
                    Anyone with an uploaded image link can view it.
                  </Typography>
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
      )}
    </Box>
  );
}

export default StudioPostEditorPage;
