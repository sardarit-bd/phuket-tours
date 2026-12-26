import type { Metadata } from "next";
import { BlogManagementView } from "@/features/admin/components/blog/blog-management-view";

export const metadata: Metadata = {
  title: "Blog Management — Admin",
  description: "Create, edit, publish, and manage blog posts.",
};

export default function AdminBlogManagementPage() {
  return <BlogManagementView />;
}
