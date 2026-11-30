import { useEffect } from "react";
import { Box, Divider, IconButton, Tooltip } from "@mui/material";
import Placeholder from "@tiptap/extension-placeholder";
import type { ReactNode } from "react";
import {
    FormatBold,
    FormatItalic,
    FormatStrikethrough,
    FormatListBulleted,
    FormatListNumbered,
    FormatQuote,
    Code,
    Link as LinkIcon,
    Image as ImageIcon,
    Undo,
    Redo,
    HorizontalRule,
} from "@mui/icons-material";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

export default function RichTextEditor({
    value,
    onChange,
    placeholder = "Start writing your post...",
}: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            LinkExtension.configure({
                openOnClick: false,
                autolink: true,
                linkOnPaste: true,
            }),
            ImageExtension.configure({
                inline: false,
                allowBase64: false,
            }),
            Placeholder.configure({
                placeholder,
            }),
        ],
        content: value,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
        editorProps: {
            attributes: {
                class: "rich-text-editor",
                "data-placeholder": placeholder,
            },
        },
    });

    // Synchronize external value changes with the editor.
    useEffect(() => {
        if (!editor) return;

        const currentContent = editor.getHTML();

        if (value !== currentContent) {
            editor.commands.setContent(value || "");
        }
    }, [editor, value]);

    if (!editor) {
        return null;
    }

    const handleLink = () => {
        const previousUrl = editor.getAttributes("link").href || "";
        const url = window.prompt("Enter URL", previousUrl);

        if (url === null) return;

        if (!url.trim()) {
            editor.chain().focus().unsetLink().run();
            return;
        }

        editor.chain().focus().setLink({ href: url.trim() }).run();
    };

    const handleImage = () => {
        const url = window.prompt("Enter image URL");

        if (!url?.trim()) return;

        editor.chain().focus().setImage({ src: url.trim() }).run();
    };

    const toolbarButton = (
        title: string,
        icon: ReactNode,
        action: () => void,
        active = false,
        disabled = false
    ) => (
        <Tooltip title={title} key={title}>
            <span>
                <IconButton
                    size="small"
                    onClick={action}
                    disabled={disabled}
                    sx={{
                        borderRadius: 1,
                        backgroundColor: active ? "action.selected" : "transparent",
                        color: active ? "primary.main" : "text.secondary",
                        "&:hover": {
                            backgroundColor: "action.hover",
                        },
                    }}
                >
                    {icon}
                </IconButton>
            </span>
        </Tooltip>
    );

    return (
        <Box
            sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                overflow: "hidden",
                backgroundColor: "background.paper",
            }}
        >
            {/* Toolbar */}
            <Box
                sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 0.5,
                    p: 1,
                    backgroundColor: "action.hover",
                }}
            >
                {toolbarButton(
                    "Bold",
                    <FormatBold />,
                    () => editor.chain().focus().toggleBold().run(),
                    editor.isActive("bold")
                )}

                {toolbarButton(
                    "Italic",
                    <FormatItalic />,
                    () => editor.chain().focus().toggleItalic().run(),
                    editor.isActive("italic")
                )}

                {toolbarButton(
                    "Strikethrough",
                    <FormatStrikethrough />,
                    () => editor.chain().focus().toggleStrike().run(),
                    editor.isActive("strike")
                )}

                <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

                {toolbarButton(
                    "Heading 1",
                    <Box sx={{ fontSize: 13, fontWeight: 700 }}>H1</Box>,
                    () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
                    editor.isActive("heading", { level: 1 })
                )}

                {toolbarButton(
                    "Heading 2",
                    <Box sx={{ fontSize: 13, fontWeight: 700 }}>H2</Box>,
                    () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
                    editor.isActive("heading", { level: 2 })
                )}

                {toolbarButton(
                    "Heading 3",
                    <Box sx={{ fontSize: 13, fontWeight: 700 }}>H3</Box>,
                    () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
                    editor.isActive("heading", { level: 3 })
                )}

                <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

                {toolbarButton(
                    "Bullet List",
                    <FormatListBulleted />,
                    () => editor.chain().focus().toggleBulletList().run(),
                    editor.isActive("bulletList")
                )}

                {toolbarButton(
                    "Numbered List",
                    <FormatListNumbered />,
                    () => editor.chain().focus().toggleOrderedList().run(),
                    editor.isActive("orderedList")
                )}

                {toolbarButton(
                    "Blockquote",
                    <FormatQuote />,
                    () => editor.chain().focus().toggleBlockquote().run(),
                    editor.isActive("blockquote")
                )}

                {toolbarButton(
                    "Code Block",
                    <Code />,
                    () => editor.chain().focus().toggleCodeBlock().run(),
                    editor.isActive("codeBlock")
                )}

                <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

                {toolbarButton(
                    "Insert Link",
                    <LinkIcon />,
                    handleLink,
                    editor.isActive("link")
                )}

                {toolbarButton(
                    "Insert Image",
                    <ImageIcon />,
                    handleImage
                )}

                {toolbarButton(
                    "Horizontal Rule",
                    <HorizontalRule />,
                    () => editor.chain().focus().setHorizontalRule().run()
                )}

                <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

                {toolbarButton(
                    "Undo",
                    <Undo />,
                    () => editor.chain().focus().undo().run(),
                    false,
                    !editor.can().undo()
                )}

                {toolbarButton(
                    "Redo",
                    <Redo />,
                    () => editor.chain().focus().redo().run(),
                    false,
                    !editor.can().redo()
                )}
            </Box>

            <Divider />

            {/* Editor */}
            <Box
                sx={{
                    px: 2.5,
                    py: 2,
                    minHeight: 400,
                    cursor: "text",
                    "& .rich-text-editor": {
                        outline: "none",
                        minHeight: 360,
                        lineHeight: 1.8,
                        fontSize: "1rem",
                        color: "text.primary",
                        "& p": {
                            margin: "0 0 1em",
                        },
                        "& h1": {
                            fontSize: "2rem",
                            margin: "1em 0 0.5em",
                        },
                        "& h2": {
                            fontSize: "1.6rem",
                            margin: "1em 0 0.5em",
                        },
                        "& h3": {
                            fontSize: "1.3rem",
                            margin: "1em 0 0.5em",
                        },
                        "& ul, & ol": {
                            paddingLeft: "1.5rem",
                        },
                        "& blockquote": {
                            borderLeft: "4px solid",
                            borderColor: "primary.main",
                            pl: 2,
                            ml: 0,
                            color: "text.secondary",
                        },
                        "& pre": {
                            backgroundColor: "action.hover",
                            padding: 2,
                            borderRadius: 1,
                            overflowX: "auto",
                        },
                        "& code": {
                            fontFamily: "monospace",
                        },
                        "& img": {
                            maxWidth: "100%",
                            height: "auto",
                            borderRadius: 2,
                        },
                        "& a": {
                            color: "primary.main",
                        },
                        "& hr": {
                            border: 0,
                            borderTop: "1px solid",
                            borderColor: "divider",
                            my: 3,
                        },
                        "& p.is-editor-empty:first-child::before": {
                            content: "attr(data-placeholder)",
                            float: "left",
                            color: "text.disabled",
                            pointerEvents: "none",
                            height: 0,
                        },
                    },
                }}
            >
                <EditorContent editor={editor} />
            </Box>
        </Box>
    );
}