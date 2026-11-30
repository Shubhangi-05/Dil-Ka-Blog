import { Box } from "@mui/material";
import DOMPurify from "dompurify";

interface RichContentProps {
  content: string;
}

export default function RichContent({ content }: RichContentProps) {
  const sanitizedContent = DOMPurify.sanitize(content || "");

  return (
    <Box
      sx={{
        lineHeight: 1.8,
        fontSize: "1rem",
        color: "text.primary",
        overflowWrap: "anywhere",

        "& p": {
          mb: 2,
        },

        "& h1": {
          fontSize: "2rem",
          fontWeight: 700,
          mt: 3,
          mb: 2,
        },

        "& h2": {
          fontSize: "1.6rem",
          fontWeight: 700,
          mt: 3,
          mb: 1.5,
        },

        "& h3": {
          fontSize: "1.3rem",
          fontWeight: 600,
          mt: 2.5,
          mb: 1,
        },

        "& ul, & ol": {
          pl: 3,
          mb: 2,
        },

        "& li": {
          mb: 0.5,
        },

        "& blockquote": {
          borderLeft: "4px solid",
          borderColor: "primary.main",
          pl: 2,
          py: 1,
          ml: 0,
          color: "text.secondary",
        },

        "& pre": {
          overflowX: "auto",
          p: 2,
          borderRadius: 2,
          backgroundColor: "action.hover",
        },

        "& code": {
          fontFamily: "monospace",
        },

        "& img": {
          display: "block",
          maxWidth: "100%",
          height: "auto",
          borderRadius: 2,
          my: 3,
        },

        "& a": {
          color: "primary.main",
          textDecoration: "underline",
        },

        "& hr": {
          border: 0,
          borderTop: "1px solid",
          borderColor: "divider",
          my: 3,
        },
      }}
    >
      <div dangerouslySetInnerHTML={{ __html: sanitizedContent }} />
    </Box>
  );
}