import PoetryAboutPage from "../../templates/poetry/pages/PoetryAboutPage";
import TechnicalAboutPage from "../../templates/technical/pages/TechnicalAboutPage";
import JournalAboutPage from "../../templates/journal/pages/JournalAboutPage";
import type { ReaderProps } from "../types/reader";
function BlogAboutPage({ blog }: ReaderProps) {
  switch (blog.template) {
    case "poetry":
      return <PoetryAboutPage blog={blog} />;

    case "technical":
      return <TechnicalAboutPage blog={blog} />;

    case "journal":
      return <JournalAboutPage blog={blog} />;

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogAboutPage;
