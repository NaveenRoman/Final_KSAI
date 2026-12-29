import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookDemoPreviewForm } from "@/components/demo/BookDemoPreviewForm";

export const metadata: Metadata = {
  title: "Book a Demo (Preview) | KnowledgeStream AI",
  robots: { index: false, follow: false },
};

export default function BookDemoPreviewPage() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV)
  ) {
    notFound();
  }
  return <BookDemoPreviewForm />;
}
