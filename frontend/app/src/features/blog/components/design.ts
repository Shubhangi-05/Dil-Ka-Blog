import type { Design } from "../types/blog.types";
export const palettes = {
  clay: ["#fff6e9", "#91421c"],
  forest: ["#eef6e9", "#245337"],
  indigo: ["#f0f2ff", "#383679"],
  rose: ["#fff0f4", "#922953"],
  midnight: ["#191d31", "#f8dfae"],
  paper: ["#fafaf8", "#23282f"],
};
export const fonts = {
  serif: "Georgia, serif",
  sans: "Arial, sans-serif",
  mono: "monospace",
};
export function readingStyle(design?: Design | null) {
  if (!design) return {};
  const [paper, ink] = palettes[design.palette];
  return {
    backgroundColor: paper,
    minHeight: "100%",
    "& > .MuiBox-root, & .MuiCard-root, & header": { backgroundColor: paper },
    "& .MuiTypography-root, & p, & a": { fontFamily: fonts[design.font] },
    "& .MuiTypography-root:not(.MuiButton-root), & a:not(.MuiButton-root)": {
      color: ink,
    },
    "& p": { lineHeight: design.spacing === "relaxed" ? 2 : 1.4 },
    "& .MuiButton-contained": { backgroundColor: ink, color: "white" },
  };
}
