import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { CSSProperties } from "react";
import type { ReaderProps } from "../types/reader";
import type { Design, Section } from "../types/blog.types";
import type { LocalizedPost } from "../types/post.types";
import type { BlogTranslation } from "../types/translation.types";
import { fonts, palettes } from "./design";
import RichContent from "./RichContent";
import "./publication.css";

type Props = ReaderProps & {
  design: Design;
  edition: Pick<BlogTranslation, "name" | "description" | "about" | "language">;
  page: "Home" | "Post" | "Posts" | "Tag" | "About";
  preview?: boolean;
};
export default function Publication({
  blog,
  edition,
  posts,
  design,
  page,
  tag,
  preview,
}: Props) {
  const { i18n } = useTranslation();
  const hi = (preview ? edition.language : i18n.resolvedLanguage) === "hi";
  const base = "/blog/" + blog.slug;
  const [paper, ink] = palettes[design.palette];
  const featured = posts.find((p) => p.post.isFeatured) ?? posts[0];
  const topics = [...new Set(posts.flatMap((p) => p.post.tags))];
  const style = {
    "--paper": paper,
    "--ink": ink,
    "--accent": design.accent || ink,
    "--type": fonts[design.font],
    "--radius": { square: 0, soft: 12, round: 28 }[design.corners] + "px",
    "--gap": design.spacing === "compact" ? "20px" : "42px",
    "--leading": design.spacing === "compact" ? 1.5 : 1.95,
  } as CSSProperties;
  const cover = (entry: LocalizedPost) =>
    entry.post.coverImageUrl && (
      <img className="pub-cover" src={entry.post.coverImageUrl} alt="" />
    );
  const date = (entry: LocalizedPost) =>
    entry.post.publishedAt
      ? new Date(entry.post.publishedAt).toLocaleDateString(
          hi ? "hi-IN" : "en-GB",
          { day: "numeric", month: "short", year: "numeric" },
        )
      : "Draft";
  const chips = (tags: string[]) => (
    <div className="pub-tags">
      {tags.map((t) => (
        <Link key={t} to={base + "/tags/" + encodeURIComponent(t)}>
          #{t}
        </Link>
      ))}
    </div>
  );
  const card = (entry: LocalizedPost, large = false) => (
    <article key={entry.post.id} className={large ? "pub-lead" : ""}>
      <Link to={base + "/posts/" + entry.post.slug}>
        {cover(entry)}
        <div>
          <small>
            {date(entry)}{" "}
            {entry.isFallback &&
              " · " + entry.translation.language.toUpperCase()}
          </small>
          <h3>{entry.translation.title}</h3>
          <p>{entry.translation.excerpt}</p>
        </div>
      </Link>
      {chips(entry.post.tags)}
    </article>
  );
  const feed = (entries: LocalizedPost[]) => (
    <div className={"pub-feed " + design.layout}>
      {entries.map((p) => card(p))}
    </div>
  );
  const sections: Record<Section, React.ReactNode> = {
    intro: (
      <section className={"pub-hero " + design.hero}>
        <h1>{edition.name}</h1>
        <p>{edition.description}</p>
      </section>
    ),
    featured: featured && (
      <section>
        <h2>{hi ? "विशेष" : "Featured"}</h2>
        {card(featured, true)}
      </section>
    ),
    posts: (
      <section>
        <h2>{hi ? "नई रचनाएँ" : "Latest writing"}</h2>
        {feed(
          posts.filter(
            (p) => !design.sections?.includes("featured") || p !== featured,
          ),
        )}
        <Link to={base + "/posts"}>
          {hi ? "सभी रचनाएँ" : "Browse all posts"} →
        </Link>
      </section>
    ),
    topics:
      topics.length > 0 ? (
        <section>
          <h2>{hi ? "विषय" : "Topics"}</h2>
          {chips(topics)}
        </section>
      ) : null,
    about: edition.about ? (
      <section>
        <h2>{hi ? "परिचय" : "About"}</h2>
        <p>{edition.about}</p>
      </section>
    ) : null,
  };
  const entry = posts[0];
  return (
    <div
      className={"publication " + design.template}
      style={style}
      lang={edition.language}
      data-testid="publication"
    >
      <div className="pub-inner">
        <header>
          <Link to={base}>{edition.name}</Link>
          <nav>
            <Link to={base + "/posts"}>{hi ? "रचनाएँ" : "Posts"}</Link>
            <Link to={base + "/about"}>{hi ? "परिचय" : "About"}</Link>
            {!preview &&
              ["en", "hi"].map((lang) => (
                <button
                  type="button"
                  key={lang}
                  aria-pressed={i18n.resolvedLanguage === lang}
                  onClick={() => i18n.changeLanguage(lang)}
                >
                  {lang === "en" ? "EN" : "हि"}
                </button>
              ))}
          </nav>
        </header>
        {page === "Home" &&
          design.sections?.map(
            (key) =>
              sections[key] && (
                <div key={key} data-section={key}>
                  {sections[key]}
                </div>
              ),
          )}
        {page === "Post" &&
          (entry ? (
            <section className="pub-story" lang={entry.translation.language}>
              <small>
                {date(entry)} · {entry.translation.language.toUpperCase()}
              </small>
              <h1>{entry.translation.title}</h1>
              {cover(entry)}
              <RichContent content={entry.translation.content} />
              {chips(entry.post.tags)}
            </section>
          ) : (
            <p>Write a post to preview the article here.</p>
          ))}
        {page === "About" && (
          <section className="pub-story">
            <h1>{edition.name}</h1>
            <p>{edition.about || edition.description}</p>
          </section>
        )}
        {(page === "Posts" || page === "Tag") && (
          <section>
            <h1>{tag || (hi ? "सभी रचनाएँ" : "All posts")}</h1>
            {feed(posts)}
          </section>
        )}
        <footer>
          © {new Date().getFullYear()} {edition.name} · Dil Ka Blog
        </footer>
      </div>
    </div>
  );
}
