import type { Metadata } from "next";
import Link from "next/link";
import { SellForm } from "@/components/sell/SellForm";
import { YourListings } from "@/components/sell/YourListings";
import { countries, listings } from "@/lib/listings";

export const metadata: Metadata = {
  title: "Sell a kit",
  description: "List a vintage football kit in a few minutes. Every listing gets a free AI try-on for shoppers.",
};

export default function SellPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
      <nav aria-label="Breadcrumb" className="py-5 text-sm">
        <Link href="/" className="text-ink-soft underline-offset-4 hover:underline">
          ← Back to the catalog
        </Link>
      </nav>

      <header className="mb-8">
        <p className="stamp">Sell a kit</p>
        <h1 className="mt-4 font-display text-4xl font-bold uppercase leading-[1.05] tracking-tight sm:text-5xl">
          Give your old kit <span className="text-teal">a second life</span>
        </h1>
        <p className="mt-4 text-lg text-ink-soft">
          Add a few photos and the details. Shoppers can try your kit on with AI before they buy.
        </p>
      </header>

      <SellForm knownCountries={countries(listings)} />

      <div className="mt-14">
        <YourListings />
      </div>
    </div>
  );
}
