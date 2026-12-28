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
} from "@mui/material";

import { ArrowBack, Add } from "@mui/icons-material";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { api, client, slugify as generateSlug } from "../../../app/api";
import type { Blog } from "../../blog/types/blog.types";

import type { BlogTemplate } from "../../blog/types/blog.types";
import type { SupportedLanguage } from "../../blog/types/translation.types";

function StudioCreateBlogPage({ blog }: { blog?: Blog }) {
  const original = blog?.translations.find(
    (t) => t.language === blog.defaultLanguage,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const [name, setName] = useState(original?.name ?? "");
  const [slug, setSlug] = useState(blog?.slug ?? "");
  const [description, setDescription] = useState(original?.description ?? "");
  const [about, setAbout] = useState(original?.about ?? "");
  const [template, setTemplate] = useState<BlogTemplate>(
    blog?.template ?? "journal",
  );
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>(
    blog?.defaultLanguage ?? "en",
  );

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(!!blog);

  const handleNameChange = (value: string) => {
    setName(value);

    if (!slugManuallyEdited) {
      setSlug(generateSlug(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugManuallyEdited(true);
    setSlug(generateSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim() || !slug.trim()) {
      return;
    }

    setBusy(true);
    try {
      const result = await api<Blog>(
        blog ? "/blogs/" + blog.id : "/blogs",
        blog ? "PATCH" : "POST",
        {
          slug,
          template,
          name: name.trim(),
          description,
          about,
          ...(!blog && { default_language: defaultLanguage }),
        },
      );
      await client.invalidateQueries();
      navigate("/studio/blogs/" + result.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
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
        <Link to="/studio/blogs" style={{ textDecoration: "none" }}>
          <Button startIcon={<ArrowBack />} variant="outlined">
            Back
          </Button>
        </Link>

        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {blog ? "Save settings" : "Create Blog"}
          </Typography>

          <Typography sx={{ color: "text.secondary", mt: 1 }}>
            Set up your personal space for writing.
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
                Give your blog a name and a unique URL.
              </Typography>
            </Box>

            <TextField
              label="Blog Name"
              fullWidth
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. My Little Corner"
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
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A short description of your blog..."
            />

            <TextField
              label="About Your Blog"
              fullWidth
              multiline
              rows={5}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Tell your readers more about this blog..."
            />

            <Divider />

            {/* Template */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Choose a Template
              </Typography>

              <Typography sx={{ color: "text.secondary", mt: 1 }}>
                Choose the visual style that suits your writing.
              </Typography>
            </Box>

            <TextField
              select
              label="Template"
              fullWidth
              value={template}
              onChange={(e) => setTemplate(e.target.value as BlogTemplate)}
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
                This will be the original language of your blog content.
              </Typography>
            </Box>

            <TextField
              select
              label="Default Language"
              fullWidth
              disabled={!!blog}
              value={defaultLanguage}
              onChange={(e) =>
                setDefaultLanguage(e.target.value as SupportedLanguage)
              }
            >
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="hi">Hindi</MenuItem>
            </TextField>

            {error && (
              <Typography role="alert" color="error">
                {error}
              </Typography>
            )}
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
                onClick={() => navigate("/studio/blogs")}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="contained"
                startIcon={<Add />}
                disabled={busy || !name.trim() || !slug.trim()}
              >
                {blog ? "Save settings" : "Create Blog"}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default StudioCreateBlogPage;
