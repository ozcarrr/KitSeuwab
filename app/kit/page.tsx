import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KitPageSkeleton, UserKitView } from "@/components/sell/UserKitView";
import { publicFileExists } from "@/lib/assets";
import { demoModels } from "@/lib/demo-models";

export const metadata: Metadata = {
  title: "Your kit",
  description: "A kit listed from this browser, with a free AI try-on.",
  // Listings made in a browser only exist there: nothing here for search engines.
  robots: { index: false },
};

/**
 * Page for listings made in this browser (/kit?id=u-…). The data lives in
 * localStorage/IndexedDB, so everything after the shell renders on the client.
 * Seed listings keep their static pages at /kits/[id].
 */
export default function UserKitPage() {
  const models = demoModels.map((m) => ({ ...m, hasImage: publicFileExists(m.image) }));
  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <nav aria-label="Breadcrumb" className="py-5 text-sm">
        <Link href="/" className="text-ink-soft underline-offset-4 hover:underline">
          ← Back to the catalog
        </Link>
      </nav>
      <Suspense fallback={<KitPageSkeleton />}>
        <UserKitView models={models} />
      </Suspense>
    </div>
  );
}
