"use client";

import { useEffect, useRef, useState } from "react";
import { itemTitle, originalFilename } from "@/lib/locker/resolve";
import { renderShareCard, shareOrDownload, downloadBlob, ShareCardError } from "@/lib/locker/share-card";
import type { LockerItem } from "@/lib/locker/types";
import { btnDark, btnPrimary, btnSecondary } from "@/components/tryon/shared";
import { LockerDialog } from "./LockerDialog";
import { ClubTitle, ListingLine, ResultFrame, WhoWhen } from "./parts";
import { useResultImage, type ResultImage } from "./useResultImage";

export type DialogMode = "view" | "share";

export const ORIGINAL_HINT =
  "The original file keeps Clothsy's machine-readable AI label inside it.";

/** Large view of one saved try-on, or its share card. Opened from the locker grid. */
export function ItemDialog({
  item,
  initialMode,
  onClosed,
}: {
  item: LockerItem;
  initialMode: DialogMode;
  onClosed: () => void;
}) {
  const [mode, setMode] = useState<DialogMode>(initialMode);
  const image = useResultImage(item.entry.id);

  return (
    <LockerDialog
      label={mode === "share" ? "Share card" : "Saved try-on"}
      title={<ClubTitle item={item} as="p" />}
      onClosed={onClosed}
    >
      {mode === "view" ? (
        <ViewBody item={item} image={image} onShare={() => setMode("share")} />
      ) : (
        <ShareBody item={item} image={image} onBack={() => setMode("view")} />
      )}
    </LockerDialog>
  );
}

function OriginalDownload({ item, image, className }: { item: LockerItem; image: ResultImage; className: string }) {
  if (image.status !== "ready") {
    return (
      <button type="button" className={className} disabled>
        Download original
      </button>
    );
  }
  return (
    <a href={image.url} download={originalFilename(item, image.ext)} className={className}>
      Download original <span className="font-mono text-xs font-normal opacity-70 max-sm:hidden">.{image.ext}</span>
    </a>
  );
}

function ViewBody({ item, image, onShare }: { item: LockerItem; image: ResultImage; onShare: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} className="flex flex-col gap-4 outline-none sm:grid sm:grid-cols-[minmax(0,1fr)_13rem] sm:gap-5">
      <ResultFrame item={item} image={image} className="mx-auto aspect-[3/4] w-full max-w-[min(100%,calc(62dvh*0.75))]" />
      <div className="flex flex-col gap-3">
        <ListingLine item={item} />
        <WhoWhen item={item} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
          <button type="button" className={`${btnPrimary} px-3`} onClick={onShare} disabled={image.status !== "ready"}>
            Share card
          </button>
          <OriginalDownload item={item} image={image} className={`${btnSecondary} px-3 text-sm`} />
        </div>
        <p className="text-xs text-ink-faint">{ORIGINAL_HINT}</p>
      </div>
    </div>
  );
}

type CardState =
  | { status: "making" }
  | { status: "error"; message: string }
  | { status: "ready"; blob: Blob; url: string; canShare: boolean };

function ShareBody({ item, image, onBack }: { item: LockerItem; image: ResultImage; onBack: () => void }) {
  const [card, setCard] = useState<CardState>({ status: "making" });
  const [done, setDone] = useState("");
  const headingRef = useRef<HTMLParagraphElement>(null);
  const blob = image.status === "ready" ? image.blob : null;
  const filename = `kitseuwab-${item.entry.listingId}-share-card.png`.replace(/[^\w.-]+/g, "-");

  useEffect(() => {
    if (!blob) return;
    let live = true;
    let url: string | null = null;
    renderShareCard(item, blob)
      .then((png) => {
        if (!live) return;
        url = URL.createObjectURL(png);
        const file = new File([png], filename, { type: "image/png" });
        const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
        setCard({ status: "ready", blob: png, url, canShare });
      })
      .catch((e: unknown) => {
        if (!live) return;
        setCard({
          status: "error",
          message: e instanceof ShareCardError ? e.message : "We couldn't make the card. You can still download the original.",
        });
      });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [blob, item, filename]);

  useEffect(() => {
    if (card.status !== "making") headingRef.current?.focus();
  }, [card.status]);

  if (image.status === "missing") {
    return <p className="text-sm text-stamp">The image isn&apos;t on this device any more, so there&apos;s no card to make.</p>;
  }

  const shareText = `AI-generated try-on preview of the ${itemTitle(item)} kit on KitSeuwab.`;

  return (
    <div className="flex flex-col gap-4 sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-5">
      <div className="relative mx-auto aspect-[1080/1350] w-full max-w-[min(100%,calc(60dvh*0.8))] overflow-hidden rounded-lg bg-paper-deep/70 shadow-sm">
        {card.status === "ready" ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob: URL
          <img
            src={card.url}
            alt={`Share card preview with an "AI-generated try-on" badge: ${itemTitle(item)}`}
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : card.status === "making" ? (
          <div className="absolute inset-0 grid animate-pulse place-items-center bg-ink/5 text-sm text-ink-soft">
            Making your card…
          </div>
        ) : (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-stamp">{card.message}</div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <p ref={headingRef} tabIndex={-1} className="font-semibold outline-none" aria-live="polite">
          {card.status === "ready" ? "Your card is ready" : card.status === "making" ? "Making your card…" : "No card this time"}
        </p>
        {card.status === "ready" && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
            {card.canShare && (
              <button
                type="button"
                className={`${btnPrimary} px-3`}
                onClick={async () => {
                  const r = await shareOrDownload(card.blob, filename, shareText);
                  setDone(r === "shared" ? "Shared." : r === "downloaded" ? "Card downloaded." : "");
                }}
              >
                Share
              </button>
            )}
            <button
              type="button"
              className={card.canShare ? `${btnSecondary} px-3 text-sm` : `${btnPrimary} px-3`}
              onClick={() => {
                downloadBlob(card.blob, filename);
                setDone("Card downloaded.");
              }}
            >
              Download card
            </button>
          </div>
        )}
        <p role="status" className="text-sm text-teal">
          {done}
        </p>
        <p className="text-xs text-ink-soft">
          The card is a new PNG with a visible AI badge and AI metadata (IPTC digital source type).
          &ldquo;Download original&rdquo; keeps Clothsy&apos;s own label.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
          <OriginalDownload item={item} image={image} className={`${btnSecondary} px-3 text-sm`} />
          <button type="button" className={`${btnDark} px-3 text-sm`} onClick={onBack}>
            Back to the try-on
          </button>
        </div>
      </div>
    </div>
  );
}
