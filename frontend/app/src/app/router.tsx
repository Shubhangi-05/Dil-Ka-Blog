
import { Routes, Route, Navigate } from "react-router-dom";

// Layouts
import PublicLayout from "../components/layout/PublicLayout";
import StudioLayout from "../components/layout/StudioLayout";

// Authentication pages
import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import BlogPostsPage from "../features/blog/pages/BlogPostsPage";
import BlogPostPage from "../features/blog/pages/BlogPostPage";
import NotFoundPage from "../features/blog/pages/NotFoundPage";
import BlogAboutPage from "../features/blog/pages/BlogAboutPage";
import BlogTagPage from "../features/blog/pages/BlogTagPage";

// Studio pages
import StudioDashboardPage from "../features/studio/pages/StudioDashboardPage";
import StudioBlogsPage from "../features/studio/pages/StudioBlogsPage";
import StudioCreateBlogPage from "../features/studio/pages/StudioCreateBlogPage";
import StudioBlogManagementPage from "../features/studio/pages/StudioBlogManagementPage";
import StudioBlogPostsPage from "../features/studio/pages/StudioBlogPostsPage";
import StudioPostEditorPage from "../features/studio/pages/StudioPostEditorPage";
import PostsManagementPage from "../features/studio/pages/PostsManagementPage";
import PostEditorPage from "../features/studio/pages/StudioPostEditorPage";
import TemplateSelectorPage from "../features/studio/pages/TemplateSelectorPage";
import BlogHomePage from "../features/blog/pages/BlogHomePage";
import StudioBlogSettingsPage from "../features/studio/pages/StudioBlogSettingsPage";
import StudioBlogTranslationsPage from "../features/studio/pages/StudioBlogTranslationsPage";
import StudioPostTranslationsPage from "../features/studio/pages/StudioPostTranslationPage";

function AppRouter() {
    return (
        <Routes>

            {/* Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Public Blog Routes */}
            <Route path="/blog/:blogSlug" element={<PublicLayout />}>
                {/* <Route index element={<HomePage />} /> */}
                <Route index element={<BlogHomePage />} />

                <Route path="posts" element={<BlogPostsPage />} />

                <Route
                    path="posts/:postSlug"
                    element={<BlogPostPage />}
                />
                {/* <Route path="posts" element={<PostsPage />} /> */}

                {/* <Route path="about" element={<AboutPage />} /> */}
                <Route path="about" element={<BlogAboutPage />} />
                <Route path="tags/:tag" element={<BlogTagPage />} />
            </Route>

            {/* Blog Studio Routes */}
            <Route path="/studio" element={<StudioLayout />}>
                <Route index element={<StudioDashboardPage />} />

                <Route path="blogs" element={<StudioBlogsPage />} />
                <Route path="blogs/new" element={<StudioCreateBlogPage />} />

                <Route
                    path="blogs/:id"
                    element={<StudioBlogManagementPage />}
                />

                <Route
                    path="blogs/:id/posts"
                    element={<StudioBlogPostsPage />}
                />

                <Route
                    path="blogs/:id/posts/new"
                    element={<StudioPostEditorPage />}
                />

                <Route
                    path="blogs/:id/posts/:postId/edit"
                    element={<StudioPostEditorPage />}
                />

                <Route
                    path="blogs/:id/template"
                    element={<TemplateSelectorPage />}
                />

                <Route
                    path="blogs/:id/settings"
                    element={<StudioBlogSettingsPage />}
                />
                <Route
                    path="blogs/:id/translations"
                    element={<StudioBlogTranslationsPage />}
                />
                <Route
                    path="blogs/:id/posts/:postId/translations"
                    element={<StudioPostTranslationsPage />}
                />
                <Route path="posts" element={<PostsManagementPage />} />
                <Route path="posts/new" element={<PostEditorPage />} />
                <Route path="posts/:postId/edit" element={<PostEditorPage />} />
            </Route>

            {/* Default Route */}
            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<NotFoundPage />} />

        </Routes>
    );
}

export default AppRouter;
