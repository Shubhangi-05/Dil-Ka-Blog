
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
    useParams,
    Navigate,
} from "react-router-dom";

import { useEffect, useState } from "react";

import type { Blog } from "../../blog/types/blog.types";
import type {
    BlogTranslation,
} from "../../blog/types/translation.types";

import { blogService } from "../services/blogService";
import { translationService } from "../services/translationService";

function StudioBlogTranslationsPage() {
    const { id } = useParams<{ id: string }>();

    const [blog, setBlog] = useState<Blog | null>(null);
    const [translation, setTranslation] =
        useState<BlogTranslation | null>(null);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [about, setAbout] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        const loadedBlog = blogService.getById(id);

        console.log("Route ID:", id);
        console.log("Loaded blog from service:", loadedBlog);
        console.log("All blogs from service:", blogService.getAll());
        if (!loadedBlog) {
            setLoading(false);
            return;
        }

        setBlog(loadedBlog);

        const additionalTranslation = translationService
            .getBlogTranslations(loadedBlog.id)
            .find(
                (item) => item.language !== loadedBlog.defaultLanguage
            );

        if (additionalTranslation) {
            setTranslation(additionalTranslation);
            setName(additionalTranslation.name);
            setDescription(additionalTranslation.description);
            setAbout(additionalTranslation.about);
        }

        setLoading(false);
    }, [id]);

    const resetMessages = () => {
        setError("");
        setSuccess("");
    };

    const handleAddHindi = () => {
        if (!blog || translation) return;

        const now = new Date().toISOString();

        const newTranslation: BlogTranslation = {
            id: crypto.randomUUID(),
            blogId: blog.id,
            language: "hi",
            name: "",
            description: "",
            about: "",
            status: "draft",
            source: "manual",
            approvedAt: null,
            createdAt: now,
            updatedAt: now,
        };

        try {
            translationService.saveBlogTranslation(
                blog.id,
                newTranslation
            );

            setTranslation(newTranslation);
            setName("");
            setDescription("");
            setAbout("");
            setSuccess("Hindi language has been added. You can now translate your blog.");
            setError("");
        } catch (err) {
            console.error("Failed to add Hindi translation:", err);
            setError("Unable to add Hindi translation.");
        }
    };

    const handleSave = (publish: boolean) => {
        if (!blog || !translation) return;

        resetMessages();

        if (!name.trim()) {
            setError("Translated blog name is required.");
            return;
        }

        const now = new Date().toISOString();

        const updatedTranslation: BlogTranslation = {
            ...translation,
            name: name.trim(),
            description: description.trim(),
            about: about.trim(),
            status: publish ? "published" : "draft",
            source: "manual",
            approvedAt: publish
                ? translation.approvedAt ?? now
                : null,
            updatedAt: now,
        };

        try {
            translationService.saveBlogTranslation(
                blog.id,
                updatedTranslation
            );

            setTranslation(updatedTranslation);

            setSuccess(
                publish
                    ? "Hindi translation published successfully."
                    : "Hindi translation saved as draft."
            );
        } catch (err) {
            console.error("Failed to save translation:", err);
            setError("Unable to save translation. Please try again.");
        }
    };

    const handleRemove = () => {
        if (!blog || !translation) return;

        const confirmed = window.confirm(
            "Are you sure you want to remove the Hindi translation?"
        );

        if (!confirmed) return;

        try {
            translationService.removeBlogTranslation(
                blog.id,
                translation.language
            );

            setTranslation(null);
            setName("");
            setDescription("");
            setAbout("");
            setSuccess("Hindi translation removed successfully.");
            setError("");
        } catch (err) {
            console.error("Failed to remove translation:", err);
            setError("Unable to remove translation.");
        }
    };

    if (loading) {
        return null;
    }

    if (!blog) {
        return <Navigate to="/404" replace />;
    }

    const defaultTranslation = blog.translations.find(
        (item) => item.language === blog.defaultLanguage
    );

    const isPublished =
        translation?.status === "published" &&
        translation.approvedAt !== null;

    return (
        <Box
            sx={{
                p: { xs: 2, md: 4 },
                maxWidth: 1000,
                mx: "auto",
            }}
        >
            {/* Header */}
            <Stack sx={{
                direction: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                spacing: 2,
                mb: 4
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
                        Blog Translations
                    </Typography>

                    <Typography color="text.secondary" sx={{ mt: 1 }}>
                        Manage translated versions of {blog.slug}.
                    </Typography>
                </Box>
            </Stack>

            {/* Default Language */}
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
                    <Stack sx={{
                        direction: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 2
                    }}
                    >
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                Default Language
                            </Typography>

                            <Typography color="text.secondary" sx={{ mt: 1 }}>
                                The original language of your blog.
                            </Typography>
                        </Box>

                        <Chip
                            label={
                                blog.defaultLanguage === "en"
                                    ? "English"
                                    : "Hindi"
                            }
                            color="success"
                            icon={<Translate />}
                        />
                    </Stack>

                    <Divider sx={{ my: 2 }} />

                    <Typography sx={{ fontWeight: 600 }}>
                        {defaultTranslation?.name || blog.slug}
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 1 }}
                    >
                        {defaultTranslation?.description ||
                            "No description available."}
                    </Typography>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 2 }}
                    >
                        Default language cannot be removed or changed here.
                    </Typography>
                </CardContent>
            </Card>

            {/* Additional Languages */}
            <Card
                elevation={0}
                sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 3,
                }}
            >
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Box
                        sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: { xs: "flex-start", sm: "center" },
                            flexDirection: { xs: "column", sm: "row" },
                            gap: 2,
                        }}
                    >
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                Additional Languages
                            </Typography>

                            <Typography color="text.secondary" sx={{ mt: 1 }}>
                                Add and manage translated versions of your blog.
                            </Typography>
                        </Box>

                        {!translation && (
                            <Button
                                variant="contained"
                                startIcon={<Translate />}
                                onClick={handleAddHindi}
                            >
                                Add Hindi
                            </Button>
                        )}
                    </Box>

                    <Divider sx={{ my: 3 }} />

                    {!translation ? (
                        <Box
                            sx={{
                                textAlign: "center",
                                py: 5,
                            }}
                        >
                            <Translate
                                sx={{
                                    fontSize: 42,
                                    color: "text.secondary",
                                    mb: 1,
                                }}
                            />

                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                No additional languages
                            </Typography>

                            <Typography
                                color="text.secondary"
                                sx={{ mt: 1 }}
                            >
                                Add Hindi to make your blog available in another language.
                            </Typography>
                        </Box>
                    ) : (
                        <Box>
                            <Stack sx={{
                                direction: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                flexWrap: "wrap",
                                gap: 2,
                                mb: 3
                            }}
                            >
                                <Stack sx={{ direction: "row", alignItems: "center", spacing: 1 }}>
                                    <Chip label="HI" color="primary" />
                                    <Typography sx={{ fontWeight: 700 }}>
                                        Hindi Translation
                                    </Typography>
                                </Stack>

                                <Chip
                                    label={isPublished ? "Published" : "Draft"}
                                    color={isPublished ? "success" : "warning"}
                                />
                            </Stack>

                            <Box
                                sx={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 3,
                                }}
                            >
                                <TextField
                                    label="Blog Name (Hindi)"
                                    fullWidth
                                    required
                                    value={name}
                                    onChange={(e) => {
                                        setName(e.target.value);
                                        resetMessages();
                                    }}
                                    placeholder="अपने ब्लॉग का नाम लिखें"
                                />

                                <TextField
                                    label="Description (Hindi)"
                                    fullWidth
                                    multiline
                                    rows={3}
                                    value={description}
                                    onChange={(e) => {
                                        setDescription(e.target.value);
                                        resetMessages();
                                    }}
                                    placeholder="अपने ब्लॉग का संक्षिप्त विवरण लिखें"
                                />

                                <TextField
                                    label="About Your Blog (Hindi)"
                                    fullWidth
                                    multiline
                                    rows={5}
                                    value={about}
                                    onChange={(e) => {
                                        setAbout(e.target.value);
                                        resetMessages();
                                    }}
                                    placeholder="अपने ब्लॉग के बारे में लिखें"
                                />

                                <Alert severity="info">
                                    Visitors selecting Hindi will see this translation
                                    only after it is published. Until then, the blog
                                    will fall back to its default language.
                                </Alert>
                            </Box>
                        </Box>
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
                                alignItems: { xs: "stretch", sm: "center" },
                                gap: 2
                            }}
                            >
                                <Button
                                    color="error"
                                    variant="outlined"
                                    startIcon={<DeleteOutlined />}
                                    onClick={handleRemove}
                                >
                                    Remove Hindi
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
                                        onClick={() => handleSave(true)}
                                        disabled={!name.trim()}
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

export default StudioBlogTranslationsPage;
