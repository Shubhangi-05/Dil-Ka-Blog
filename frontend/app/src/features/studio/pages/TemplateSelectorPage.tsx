
import { useState } from "react";
import {
    Box,
    Card,
    CardContent,
    CardActionArea,
    Typography,
    Button,
    Chip,
    Radio,
    Stack,
    Divider,
} from "@mui/material";

import {
    ArrowBack,
    CheckCircle,
    AutoStories,
    Code,
    MenuBook,
} from "@mui/icons-material";

import {
    useNavigate,
    useParams,
    Navigate,
} from "react-router-dom";

import type { BlogTemplate } from "../../blog/types/blog.types";
import { blogService } from "../services/blogService";

const templates: {
    id: BlogTemplate;
    name: string;
    description: string;
    features: string[];
    icon: React.ReactNode;
    previewTitle: string;
    previewDescription: string;
}[] = [
        {
            id: "poetry",
            name: "Poetry",
            description:
                "A beautiful and minimal design for poetry, quotes and creative writing.",
            features: [
                "Elegant typography",
                "Minimal layout",
                "Featured poems",
            ],
            icon: <AutoStories />,
            previewTitle: "Words from the heart",
            previewDescription: "A space for thoughts, emotions and poetry.",
        },
        {
            id: "technical",
            name: "Technical",
            description:
                "A structured design for programming tutorials, technical articles and guides.",
            features: [
                "Article-focused layout",
                "Technical content",
                "Organized categories",
            ],
            icon: <Code />,
            previewTitle: "Explore. Learn. Build.",
            previewDescription:
                "Sharing knowledge, tutorials and technical experiences.",
        },
        {
            id: "journal",
            name: "Journal",
            description:
                "A personal and welcoming design for stories, experiences and reflections.",
            features: [
                "Personal storytelling",
                "Clean typography",
                "Editorial layout",
            ],
            icon: <MenuBook />,
            previewTitle: "Stories worth sharing",
            previewDescription:
                "A collection of memories, experiences and everyday thoughts.",
        },
    ];

function TemplateSelectorPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const blog = id ? blogService.getById(id) : undefined;

    const [selectedTemplate, setSelectedTemplate] =
        useState<BlogTemplate>(blog?.template ?? "poetry");

    const [saving, setSaving] = useState(false);

    if (!blog) {
        return <Navigate to="/404" replace />;
    }

    const hasChanges = selectedTemplate !== blog.template;

    const handleApplyTemplate = () => {
        if (!hasChanges) {
            navigate(`/studio/blogs/${blog.id}`);
            return;
        }

        try {
            setSaving(true);

            blogService.update({
                ...blog,
                template: selectedTemplate,
                updatedAt: new Date().toISOString(),
            });

            navigate(`/studio/blogs/${blog.id}`);
        } catch (error) {
            console.error("Failed to update blog template:", error);
            alert("Unable to update the template. Please try again.");
            setSaving(false);
        }
    };

    const selectedTemplateDetails = templates.find(
        (template) => template.id === selectedTemplate
    );

    return (
        <Box sx={{ maxWidth: 1200, mx: "auto", pb: 4 }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                <Button
                    startIcon={<ArrowBack />}
                    onClick={() => navigate(`/studio/blogs/${blog.id}`)}
                    sx={{ mb: 2 }}
                >
                    Back to Blog
                </Button>

                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    Choose Your Template
                </Typography>

                <Typography color="text.secondary" sx={{ mt: 1 }}>
                    Select a design that represents your blog.
                    You can change it whenever you want.
                </Typography>

                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1 }}
                >
                    Blog: {blog.slug}
                </Typography>
            </Box>

            {/* Template Cards */}
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)",
                        md: "repeat(3, 1fr)",
                    },
                    gap: 3,
                }}
            >
                {templates.map((template) => {
                    const isSelected = selectedTemplate === template.id;
                    const isCurrent = blog.template === template.id;

                    return (
                        <Card
                            key={template.id}
                            variant="outlined"
                            sx={{
                                borderRadius: 3,
                                border: isSelected
                                    ? "2px solid"
                                    : "1px solid",
                                borderColor: isSelected
                                    ? "primary.main"
                                    : "divider",
                                overflow: "hidden",
                                transition: "all 0.2s ease",
                                boxShadow: isSelected ? 3 : 0,
                            }}
                        >
                            <CardActionArea
                                onClick={() => setSelectedTemplate(template.id)}
                                sx={{ height: "100%" }}
                            >
                                <Box
                                    sx={{
                                        minHeight: 165,
                                        p: 3,
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "center",
                                        alignItems: "center",
                                        textAlign: "center",
                                        background:
                                            template.id === "poetry"
                                                ? "#f7edf3"
                                                : template.id === "technical"
                                                    ? "#eaf1fa"
                                                    : "#f3f0e8",
                                        color: "#252525",
                                    }}
                                >
                                    <Box sx={{ fontSize: 42, mb: 1 }}>
                                        {template.icon}
                                    </Box>

                                    <Typography
                                        variant="h5"
                                        sx={{ fontWeight: 700 }}
                                    >
                                        {template.previewTitle}
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        sx={{ mt: 1, maxWidth: 230 }}
                                    >
                                        {template.previewDescription}
                                    </Typography>
                                </Box>

                                <CardContent>
                                    <Stack sx={{
                                        direction: "row",
                                        alignItems: "center",
                                        justifyContent: "space-between"
                                    }}
                                    >
                                        <Typography
                                            variant="h6"
                                            sx={{ fontWeight: 700 }}
                                        >
                                            {template.name}
                                        </Typography>

                                        <Radio
                                            checked={isSelected}
                                            value={template.id}
                                        />
                                    </Stack>

                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{ mt: 1, minHeight: 60 }}
                                    >
                                        {template.description}
                                    </Typography>

                                    <Divider sx={{ my: 2 }} />

                                    <Typography
                                        variant="subtitle2"
                                        sx={{ mb: 1 }}
                                    >
                                        Features
                                    </Typography>

                                    <Stack spacing={1}>
                                        {template.features.map((feature) => (
                                            <Stack
                                                key={feature}
                                                sx={{
                                                    direction: "row",
                                                    spacing: 1,
                                                    alignItems: "center"
                                                }}
                                            >
                                                <CheckCircle
                                                    fontSize="small"
                                                    color="success"
                                                />
                                                <Typography variant="body2">
                                                    {feature}
                                                </Typography>
                                            </Stack>
                                        ))}
                                    </Stack>

                                    <Stack sx={{
                                        direction: "row",
                                        spacing: 1,
                                        mt: 2,
                                        flexWrap: "wrap"
                                    }}
                                    >
                                        {isCurrent && (
                                            <Chip
                                                label="Current Template"
                                                color="success"
                                                size="small"
                                            />
                                        )}

                                        {isSelected && !isCurrent && (
                                            <Chip
                                                label="Selected"
                                                color="primary"
                                                size="small"
                                            />
                                        )}
                                    </Stack>
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    );
                })}
            </Box>

            {/* Selected Template Summary */}
            {selectedTemplateDetails && (
                <Card
                    variant="outlined"
                    sx={{ mt: 4, borderRadius: 3 }}
                >
                    <CardContent>
                        <Typography
                            variant="h6"
                            sx={{ fontWeight: 700 }}
                        >
                            Selected Template
                        </Typography>

                        <Typography
                            color="text.secondary"
                            sx={{ mt: 1 }}
                        >
                            {selectedTemplateDetails.name} —{" "}
                            {selectedTemplateDetails.description}
                        </Typography>

                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={2}
                            sx={{ mt: 3 }}
                        >
                            <Button
                                variant="contained"
                                onClick={handleApplyTemplate}
                                disabled={saving || !hasChanges}
                            >
                                {saving ? "Applying..." : "Apply Template"}
                            </Button>

                            <Button
                                variant="outlined"
                                onClick={() =>
                                    navigate(`/studio/blogs/${blog.id}`)
                                }
                            >
                                Cancel
                            </Button>
                        </Stack>
                    </CardContent>
                </Card>
            )}
        </Box>
    );
}

export default TemplateSelectorPage;
