import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  MenuItem,
  Stack,
  Divider,
  Alert,
} from "@mui/material";

import {
  ArrowBack,
  Save,
} from "@mui/icons-material";

import { Link, useNavigate, useParams, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import type { Blog } from "../../blog/types/blog.types";
import type { BlogTemplate } from "../../blog/types/blog.types";
import type { SupportedLanguage } from "../../blog/types/translation.types";

import { blogService } from "../services/blogService";

function StudioBlogSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [blog, setBlog] = useState<Blog | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [about, setAbout] = useState("");
  const [template, setTemplate] = useState<BlogTemplate>("journal");
  const [defaultLanguage, setDefaultLanguage] =
    useState<SupportedLanguage>("en");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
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
    setSlug(loadedBlog.slug);
    setTemplate(loadedBlog.template);
    setDefaultLanguage(loadedBlog.defaultLanguage);

    const translation = loadedBlog.translations.find(
      (item) => item.language === loadedBlog.defaultLanguage
    );

    if (translation) {
      setName(translation.name);
      setDescription(translation.description);
      setAbout(translation.about);
    }

    setLoading(false);
  }, [id]);

  const generateSlug = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const handleSlugChange = (value: string) => {
    setSlug(generateSlug(value));
    setSuccess(false);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess(false);

    if (!blog) {
      return;
    }

    if (!name.trim() || !slug.trim()) {
      setError("Blog name and slug are required.");
      return;
    }

    const existingBlogWithSlug = blogService.getAll().find(
      (item) =>
        item.slug.toLowerCase() === slug.toLowerCase() &&
        item.id !== blog.id
    );

    if (existingBlogWithSlug) {
      setError("This blog URL slug is already in use.");
      return;
    }

    const now = new Date().toISOString();

    const existingTranslation = blog.translations.find(
      (item) => item.language === blog.defaultLanguage
    );

    if (!existingTranslation) {
      setError("The default language translation could not be found.");
      return;
    }

    const updatedTranslation = {
      ...existingTranslation,
      name: name.trim(),
      description: description.trim(),
      about: about.trim(),
      updatedAt: now,
    };

    const updatedBlog: Blog = {
      ...blog,
      slug: slug.trim(),
      template,
      defaultLanguage,
      translations: blog.translations.map((translation) =>
        translation.language === blog.defaultLanguage
          ? updatedTranslation
          : translation
      ),
      updatedAt: now,
    };

    blogService.update(updatedBlog);

    setBlog(updatedBlog);
    setSuccess(true);
  };

  if (loading) {
    return null;
  }

  if (!blog) {
    return <Navigate to="/404" replace />;
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 900, mx: "auto" }}>
      {/* Header */}
      <Stack
        sx={{
          direction: "row",
          alignItems: "center",
          gap: 2,
          mb: 3,
        }}
      >
        <Link
          to={`/studio/blogs/${blog.id}`}
          style={{ textDecoration: "none" }}
        >
          <Button startIcon={<ArrowBack />} variant="outlined">
            Back
          </Button>
        </Link>

        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Blog Settings
          </Typography>

          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            Update your blog details and preferences.
          </Typography>
        </Box>
      </Stack>

      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            {/* Basic Information */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Basic Information
              </Typography>

              <Typography sx={{ color: "text.secondary", mt: 1 }}>
                Update your blog's name and details.
              </Typography>
            </Box>

            <TextField
              label="Blog Name"
              fullWidth
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSuccess(false);
              }}
            />

            <TextField
              label="Blog URL Slug"
              fullWidth
              required
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              helperText={`Your blog URL: /blog/${slug || "your-blog-name"}`}
            />

            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setSuccess(false);
              }}
              placeholder="A short description of your blog..."
            />

            <TextField
              label="About Your Blog"
              fullWidth
              multiline
              rows={5}
              value={about}
              onChange={(e) => {
                setAbout(e.target.value);
                setSuccess(false);
              }}
              placeholder="Tell your readers more about this blog..."
            />

            <Divider />

            {/* Template */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Template
              </Typography>

              <Typography sx={{ color: "text.secondary", mt: 1 }}>
                Choose the visual style for your blog.
              </Typography>
            </Box>

            <TextField
              select
              label="Template"
              fullWidth
              value={template}
              onChange={(e) => {
                setTemplate(e.target.value as BlogTemplate);
                setSuccess(false);
              }}
            >
              <MenuItem value="poetry">Poetry</MenuItem>
              <MenuItem value="technical">Technical</MenuItem>
              <MenuItem value="journal">Journal</MenuItem>
            </TextField>

            <Divider />

            {/* Language */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Language
              </Typography>

              <Typography sx={{ color: "text.secondary", mt: 1 }}>
                The original language of your blog content.
              </Typography>
            </Box>

            <TextField
              select
              label="Default Language"
              fullWidth
              value={defaultLanguage}
              onChange={(e) => {
                setDefaultLanguage(
                  e.target.value as SupportedLanguage
                );
                setSuccess(false);
              }}
              disabled
            >
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="hi">Hindi</MenuItem>
            </TextField>

            <Typography variant="caption" color="text.secondary">
              Default language cannot currently be changed after blog creation.
            </Typography>

            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success">
                Blog settings saved successfully.
              </Alert>
            )}

            {/* Actions */}
            <Divider />

            <Box
              sx={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 2,
                flexWrap: "wrap",
              }}
            >
              <Button
                variant="outlined"
                onClick={() => navigate(`/studio/blogs/${blog.id}`)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="contained"
                startIcon={<Save />}
                disabled={!name.trim() || !slug.trim()}
              >
                Save Changes
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default StudioBlogSettingsPage;