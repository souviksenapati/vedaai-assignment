import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "VedaAI — AI Assessment Extraction & Answer Mapping",
  description:
    "Upload a question paper and student answer sheet. AI extracts questions, maps answers, provides grading and feedback.",
  keywords: ["AI assessment", "answer mapping", "question extraction", "VedaAI", "teacher toolkit"],
  openGraph: {
    title: "VedaAI — AI Assessment Tool",
    description: "AI-powered question extraction and answer mapping for teachers",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>{children}</body>
    </html>
  );
}
