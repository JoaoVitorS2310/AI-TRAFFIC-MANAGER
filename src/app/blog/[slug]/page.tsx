import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  date: string;
};

export const metadata = {
  title: "[slug] - AI Traffic Manager Blog",
  description:
    "Artigo do blog: {title} - insights sobre gestão de tráfego pago, Meta Ads, Google Ads e estratégias de marketing digital com IA.",
  keywords: ["AI Traffic Manager", "blog", "tráfego pago", "Meta Ads", "Google Ads", "{title}"],
  openGraph: {
    title: "{title} - AI Traffic Manager Blog",
    description:
      "Artigo do blog: {title} - insights sobre gestão de tráfego pago, Meta Ads, Google Ads e estratégias de marketing digital com IA.",
    url: "/blog/[slug]",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "{title} - AI Traffic Manager",
      },
    ],
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
  },
  twitter: {
    card: "summary_large_image",
    title: "{title} - AI Traffic Manager Blog",
    description:
      "Artigo do blog: {title} - insights sobre gestão de tráfego pago, Meta Ads, Google Ads e estratégias de marketing digital com IA.",
  },
};

export default function BlogPostPage({
  params,
}: { params: { slug: string } }) {
  // Mock data - in a real project this would come from a CMS or database
  const post: Post = {
    id: params.slug,
    title: params.slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    slug: params.slug,
    excerpt:
      "Confira este artigo detalhado sobre {title} com estratégias completas de tráfego pago e insights de IA.",
    date: "24 de novembro de 2024",
  };

  return (
    <main className="min-h-screen bg-background">
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-gradient-to-b from-background via-mixed to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title={post.title}
            description={`Artigo: ${post.title}`}
          />
          <div className="mt-6 text-sm text-muted-foreground">
            <span>{post.date}</span>
          </div>
          <div className="mt-8 text-muted-foreground/70 line-clamp-5">
            {post.excerpt}
          </div>
          <div className="mt-12">
            <p>
              <Link
                href="/blog"
                className="text-primary underline-offset-4 hover:text-primary/90 transition-colors"
              >
                Voltar ao blog
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}