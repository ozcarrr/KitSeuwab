"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ConditionMeter } from "@/components/ConditionMeter";
import { KitArt } from "@/components/KitArt";
import { btnPrimary } from "@/components/tryon/shared";
import { CONDITIONS, SIZES, type Condition, type KitPattern, type Size } from "@/lib/listings";
import { prepareGarmentPhoto } from "@/lib/sell/prepare-garment";
import { composeTryOnTitle, createUserListing, eraForYear, saveSeller, useSeller } from "@/lib/sell/store";
import {
  KIT_COLOURS,
  LANGUAGE_OPTIONS,
  MAX_PHOTOS,
  NAME_MAX,
  NICKNAME_RE,
  PRICE_MAX,
  PRICE_MIN,
  STORY_MAX,
  YEAR_MAX,
  YEAR_MIN,
  type KitColour,
  type SellerProfile,
} from "@/lib/sell/types";
import { describedBy, Field, FieldError, FormSection, inputClass, radioChipClass } from "./fields";
import { PhotoPicker, type PhotoItem } from "./PhotoPicker";

const PATTERN_LABELS: Record<KitPattern, string> = {
  plain: "Plain",
  sash: "Diagonal sash",
  stripes: "Vertical stripes",
  pinstripes: "Pinstripes",
  band: "Chest band",
  panels: "Side panels",
  geo: "Geometric print",
  ringer: "Contrast collar and cuffs",
};
const PATTERNS = Object.keys(PATTERN_LABELS) as KitPattern[];
const CITY_MAX = 40;
const COUNTRY_MAX = 56;

const HAS_LATIN = /\p{Script=Latin}/u;
/** Only Latin letters plus digits, spaces, punctuation and accents. */
const LATIN_ONLY = /^[\p{Script=Latin}\p{Script=Common}\p{M}]+$/u;
const isLatinName = (s: string) => HAS_LATIN.test(s) && LATIN_ONLY.test(s.trim());

function canonicalTag(tag: string): string | null {
  const t = tag.trim();
  if (!t) return null;
  try {
    return Intl.getCanonicalLocales(t)[0] ?? null;
  } catch {
    return null;
  }
}

function hexOf(id: KitColour): string {
  return KIT_COLOURS.find((c) => c.id === id)?.hex ?? "#ffffff";
}

type FieldId =
  | "nickname"
  | "city"
  | "photos"
  | "clubOriginal"
  | "language"
  | "otherTag"
  | "clubLatin"
  | "country"
  | "year"
  | "size"
  | "condition"
  | "price"
  | "story"
  | "primary"
  | "attested";

/** Where the error summary link sends focus (radio groups: their first option). */
const FOCUS_TARGET: Partial<Record<FieldId, string>> = {
  size: `size-${SIZES[0]}`,
  condition: `condition-${CONDITIONS[0]}`,
  primary: `primary-${KIT_COLOURS[0].id}`,
};

let photoSeq = 0;

export function SellForm({ knownCountries }: { knownCountries: string[] }) {
  const router = useRouter();
  const savedSeller = useSeller();

  // Seller: null = not edited, so the remembered profile is used.
  const [sellerDraft, setSellerDraft] = useState<SellerProfile | null>(null);
  const [editingSeller, setEditingSeller] = useState(false);
  const seller: SellerProfile = sellerDraft ?? savedSeller ?? { nickname: "", city: "" };
  const showSellerForm = editingSeller || !savedSeller;

  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [clubOriginal, setClubOriginal] = useState("");
  const [language, setLanguage] = useState<string>("ja");
  const [otherTag, setOtherTag] = useState("");
  const [clubLatin, setClubLatin] = useState("");
  const [latinAuto, setLatinAuto] = useState(false);
  const [country, setCountry] = useState("");
  const [year, setYear] = useState("");
  const [size, setSize] = useState<Size | "">("");
  const [condition, setCondition] = useState<Condition | "">("");
  const [price, setPrice] = useState("");
  const [story, setStory] = useState("");
  const [primary, setPrimary] = useState<KitColour | "">("");
  const [secondary, setSecondary] = useState<KitColour | null>(null);
  const [pattern, setPattern] = useState<KitPattern>("plain");
  const [sleeves, setSleeves] = useState<"short" | "long">("short");
  const [attested, setAttested] = useState(false);

  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Set<FieldId>>(() => new Set());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  // Set synchronously, so a second submit in the same tick (before re-render) can't create a second listing.
  const submittingRef = useRef(false);

  // Object URLs of photo previews: revoked on removal and when the page goes away.
  const photosRef = useRef<PhotoItem[]>([]);
  const removedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  const aliveRef = useRef(false);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      // Deferred so React's dev-only remount doesn't revoke URLs that are still shown.
      const items = photosRef.current;
      setTimeout(() => {
        if (aliveRef.current) return;
        for (const p of items) if (p.status === "ready") URL.revokeObjectURL(p.url);
      }, 0);
    };
  }, []);

  // ---- derived values -----------------------------------------------------
  const tag = language === "other" ? canonicalTag(otherTag) : language;
  const yearNum = /^\d{4}$/.test(year.trim()) ? Number(year.trim()) : NaN;
  const era = Number.isFinite(yearNum) ? eraForYear(yearNum) : null;
  const priceNum = /^\d+$/.test(price.trim()) ? Number(price.trim()) : NaN;
  const titlePreview =
    era && primary ? composeTryOnTitle({ year: yearNum, colours: { primary, secondary }, pattern, sleeves }) : null;

  // ---- validation ------------------------------------------------------------
  const errors: Partial<Record<FieldId, string>> = {};
  if (showSellerForm) {
    if (!NICKNAME_RE.test(seller.nickname.trim()))
      errors.nickname = "Use 3 to 24 letters, numbers, dots, dashes or underscores (no spaces).";
    if (!seller.city.trim()) errors.city = "Add your city, so buyers know where the kit ships from.";
    else if (seller.city.trim().length > CITY_MAX) errors.city = `Keep the city under ${CITY_MAX} characters.`;
  }
  const readyPhotos = photos.filter((p): p is Extract<PhotoItem, { status: "ready" }> => p.status === "ready");
  if (photos.length === 0) errors.photos = "Add at least one photo of the kit.";
  else if (photos.some((p) => p.status === "preparing")) errors.photos = "Wait a moment: your photos are still being prepared.";
  else if (photos.some((p) => p.status === "error")) errors.photos = "Remove the photos that didn't work, or replace them.";
  if (!clubOriginal.trim()) errors.clubOriginal = "Add the club's name as the club writes it.";
  else if (clubOriginal.trim().length > NAME_MAX) errors.clubOriginal = `Keep the name under ${NAME_MAX} characters.`;
  if (language === "other" && !tag)
    errors.otherTag = otherTag.trim()
      ? "That doesn't look like a language code. Try something like \"vi\", \"sw\" or \"pt-BR\"."
      : "Add a language code, like \"vi\", \"sw\" or \"pt-BR\".";
  if (!clubLatin.trim()) errors.clubLatin = "Add the name in Latin letters, so people can search for it.";
  else if (!HAS_LATIN.test(clubLatin)) errors.clubLatin = "Use Latin letters (A to Z) here.";
  else if (clubLatin.trim().length > NAME_MAX) errors.clubLatin = `Keep the name under ${NAME_MAX} characters.`;
  if (!country.trim()) errors.country = "Add the club's country.";
  else if (country.trim().length > COUNTRY_MAX) errors.country = `Keep the country under ${COUNTRY_MAX} characters.`;
  if (!year.trim()) errors.year = "Add the year of the kit.";
  else if (!era) errors.year = `Enter a year from ${YEAR_MIN} to ${YEAR_MAX}. We only list kits from the 1980s to the 2000s.`;
  if (!size) errors.size = "Choose a size.";
  if (!condition) errors.condition = "Choose the condition.";
  if (!price.trim()) errors.price = "Add a price.";
  else if (!Number.isFinite(priceNum) || priceNum < PRICE_MIN || priceNum > PRICE_MAX)
    errors.price = `Enter a whole number of dollars from ${PRICE_MIN} to ${PRICE_MAX}.`;
  if (!story.trim()) errors.story = "Tell buyers a little about the kit.";
  else if (story.length > STORY_MAX) errors.story = `Keep it under ${STORY_MAX} characters.`;
  if (!primary) errors.primary = "Choose the main colour.";
  if (!attested) errors.attested = "Please confirm before you publish.";

  const errorList = (Object.keys(errors) as FieldId[]).map((id) => ({ id, message: errors[id]! }));
  const show = (id: FieldId) => (submitted || touched.has(id) ? (errors[id] ?? null) : null);
  const blur = (id: FieldId) => () =>
    setTouched((t) => {
      if (t.has(id)) return t;
      const next = new Set(t);
      next.add(id);
      return next;
    });
  const invalid = (id: FieldId) => (show(id) ? true : undefined);

  // ---- photos ----------------------------------------------------------------
  function addPhotos(files: File[]) {
    const room = MAX_PHOTOS - photosRef.current.length;
    const take = files.slice(0, Math.max(0, room));
    const items: PhotoItem[] = take.map((f) => ({ key: `photo-${++photoSeq}`, name: f.name, status: "preparing" }));
    setPhotos((ps) => [...ps, ...items]);
    setTouched((t) => new Set(t).add("photos"));
    take.forEach((file, i) => {
      const key = items[i].key;
      prepareGarmentPhoto(file).then(
        (blob) => {
          // Removed while preparing, or the form is gone: no preview URL to leak.
          if (removedRef.current.has(key) || !aliveRef.current) return;
          const url = URL.createObjectURL(blob);
          setPhotos((ps) => ps.map((p) => (p.key === key ? { key, name: p.name, status: "ready", blob, url } : p)));
        },
        (err: unknown) => {
          const message =
            typeof err === "object" && err && "message" in err && typeof err.message === "string"
              ? err.message
              : "We couldn't use that kit photo. Please try a JPEG or PNG.";
          setPhotos((ps) => ps.map((p) => (p.key === key ? { key, name: p.name, status: "error", error: message } : p)));
        },
      );
    });
  }

  function removePhoto(key: string) {
    removedRef.current.add(key);
    const item = photosRef.current.find((p) => p.key === key);
    if (item?.status === "ready") URL.revokeObjectURL(item.url);
    setPhotos((ps) => ps.filter((p) => p.key !== key));
  }

  function makeFront(key: string) {
    setPhotos((ps) => {
      const item = ps.find((p) => p.key === key);
      return item ? [item, ...ps.filter((p) => p.key !== key)] : ps;
    });
  }

  function movePhoto(key: string, delta: -1 | 1) {
    setPhotos((ps) => {
      const i = ps.findIndex((p) => p.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= ps.length) return ps;
      const next = [...ps];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  // ---- club name ---------------------------------------------------------------
  function onOriginalChange(v: string) {
    setClubOriginal(v);
    // Names already in Latin letters need no romanization: copy them over until the seller edits it.
    if (latinAuto || !clubLatin) {
      const latin = isLatinName(v);
      setClubLatin(latin ? v.trim() : "");
      setLatinAuto(latin);
    }
  }

  // ---- submit ------------------------------------------------------------------
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    setSubmitted(true);
    setSubmitError(null);
    if (errorList.length > 0) {
      // Render the summary first, then move focus to it.
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const profile: SellerProfile = { nickname: seller.nickname.trim(), city: seller.city.trim() };
    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (showSellerForm) saveSeller(profile);
      const listing = await createUserListing(
        {
          clubNameOriginal: clubOriginal.trim(),
          clubNameLatin: clubLatin.trim(),
          languageTag: tag!,
          country: country.trim(),
          year: yearNum,
          era: era!,
          size: size as Size,
          condition: condition as Condition,
          price: priceNum,
          story: story.trim(),
          colours: { primary: primary as KitColour, secondary },
          pattern,
          sleeves,
          photos: readyPhotos.map((p) => p.blob),
          attested: true,
        },
        profile,
      );
      router.push(`/kit?id=${encodeURIComponent(listing.id)}&new=1`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "We couldn't save your listing. Please try again.");
      submittingRef.current = false;
      setSubmitting(false);
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }

  const showSummary = (submitted && errorList.length > 0) || submitError;

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6" aria-describedby="sell-local-note">
      <p id="sell-local-note" className="rounded-xl border-[1.5px] border-teal/40 bg-teal/10 p-4 text-sm">
        <strong className="font-semibold">No account needed.</strong> Your listing is saved in this browser only
        (demo). Other people won&apos;t see it, and clearing your browser data removes it.
      </p>

      {showSummary && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby="sell-summary-title"
          className="rounded-xl border-2 border-stamp bg-card p-4 outline-none focus-visible:outline-3 focus-visible:outline-teal"
        >
          {submitError ? (
            <>
              <h2 id="sell-summary-title" className="font-semibold text-stamp">
                Your listing wasn&apos;t saved
              </h2>
              <p className="mt-1 text-sm">{submitError}</p>
            </>
          ) : (
            <>
              <h2 id="sell-summary-title" className="font-semibold text-stamp">
                {errorList.length === 1 ? "1 thing to fix" : `${errorList.length} things to fix`} before publishing
              </h2>
              <ul className="mt-2 grid gap-1 text-sm">
                {errorList.map((e) => (
                  <li key={e.id}>
                    <a
                      href={`#${FOCUS_TARGET[e.id] ?? e.id}`}
                      className="underline underline-offset-4"
                      onClick={(ev) => {
                        ev.preventDefault();
                        const target = document.getElementById(FOCUS_TARGET[e.id] ?? e.id);
                        // With 4 photos the file input is disabled: go to the first photo's controls instead.
                        const el =
                          target instanceof HTMLInputElement && target.disabled
                            ? document.querySelector<HTMLElement>('ol[aria-label="Your photos"] button')
                            : target;
                        el?.focus();
                        el?.closest("section, label, div")?.scrollIntoView({ block: "center" });
                      }}
                    >
                      {e.message}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {/* 1. Seller */}
      <FormSection n={1} id="sec-seller" title="You" intro="Buyers see your nickname and city. No email, no password.">
        {showSellerForm ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="nickname"
              label="Nickname"
              hint="Shown as @nickname. 3 to 24 letters, numbers, . - or _"
              error={show("nickname")}
            >
              <div className="flex items-center rounded-lg">
                <span aria-hidden="true" className="mr-1.5 text-ink-faint">
                  @
                </span>
                <input
                  id="nickname"
                  className={inputClass}
                  value={seller.nickname}
                  onChange={(e) => setSellerDraft({ ...seller, nickname: e.target.value })}
                  onBlur={blur("nickname")}
                  autoComplete="nickname"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={24}
                  placeholder="e.g. shirt_archive_77"
                  aria-invalid={invalid("nickname")}
                  aria-describedby={describedBy("nickname", { hint: true, error: show("nickname") })}
                />
              </div>
            </Field>
            <Field id="city" label="City" error={show("city")}>
              <input
                id="city"
                className={inputClass}
                value={seller.city}
                onChange={(e) => setSellerDraft({ ...seller, city: e.target.value })}
                onBlur={blur("city")}
                autoComplete="address-level2"
                maxLength={CITY_MAX}
                placeholder="e.g. Lisbon"
                aria-invalid={invalid("city")}
                aria-describedby={describedBy("city", { error: show("city") })}
              />
            </Field>
            {savedSeller && (
              <p className="text-sm text-ink-soft sm:col-span-2">We&apos;ll remember the changes for next time.</p>
            )}
          </div>
        ) : savedSeller ? (
          <div className="flex flex-wrap items-center gap-3">
            <div
              aria-hidden="true"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teal font-display text-lg font-bold uppercase text-paper"
            >
              {savedSeller.nickname.slice(0, 1)}
            </div>
            <p className="min-w-0 flex-1">
              Selling as <strong className="font-semibold">@{savedSeller.nickname}</strong>
              <span className="block text-sm text-ink-soft">{savedSeller.city}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setSellerDraft(savedSeller);
                setEditingSeller(true);
                requestAnimationFrame(() => document.getElementById("nickname")?.focus());
              }}
              className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-ink/25 bg-card px-4 text-sm font-semibold hover:border-ink"
            >
              Change
            </button>
          </div>
        ) : null}
      </FormSection>

      {/* 2. Photos */}
      <FormSection
        n={2}
        id="sec-photos"
        title="Photos"
        intro="Shoppers try the kit on from your first photo, so make it a clear front view."
      >
        <PhotoPicker
          photos={photos}
          error={show("photos")}
          onAdd={addPhotos}
          onRemove={removePhoto}
          onMakeFront={makeFront}
          onMove={movePhoto}
        />
      </FormSection>

      {/* 3. Club */}
      <FormSection n={3} id="sec-club" title="The club" intro="Keep the name in the club's own language and script.">
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <Field
            id="clubOriginal"
            label="Club name, as the club writes it"
            hint={
              <>
                Any script: Japanese, Arabic, Greek, Cyrillic and more. For example{" "}
                <span lang="ja">月見坂ローヴァーズ</span> (a made-up club).
              </>
            }
            error={show("clubOriginal")}
          >
            <input
              id="clubOriginal"
              className={`${inputClass} text-lg`}
              value={clubOriginal}
              onChange={(e) => onOriginalChange(e.target.value)}
              onBlur={blur("clubOriginal")}
              dir="auto"
              lang={tag ?? undefined}
              maxLength={NAME_MAX}
              autoComplete="off"
              aria-invalid={invalid("clubOriginal")}
              aria-describedby={describedBy("clubOriginal", { hint: true, error: show("clubOriginal") })}
            />
          </Field>
          <Field id="language" label="Language of the name">
            <select
              id="language"
              className={inputClass}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.tag} value={l.tag}>
                  {l.label}
                </option>
              ))}
              <option value="other">Other…</option>
            </select>
          </Field>
        </div>

        {language === "other" && (
          <Field
            id="otherTag"
            label="Language code"
            hint={
              <>
                A short code like <code>vi</code> (Vietnamese), <code>sw</code> (Swahili) or <code>pt-BR</code>. It
                helps browsers show the right letters.
              </>
            }
            error={show("otherTag")}
          >
            <input
              id="otherTag"
              className={`${inputClass} sm:max-w-60`}
              value={otherTag}
              onChange={(e) => setOtherTag(e.target.value)}
              onBlur={blur("otherTag")}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              maxLength={35}
              aria-invalid={invalid("otherTag")}
              aria-describedby={describedBy("otherTag", { hint: true, error: show("otherTag") })}
            />
          </Field>
        )}

        <Field
          id="clubLatin"
          label="Name in Latin letters"
          hint={
            latinAuto
              ? "Your name is already in Latin letters, so we copied it. Change it if you like. Used for search only."
              : "How you'd spell it in A to Z, e.g. Tsukimizaka Rovers. Used for search only; shoppers see the original name."
          }
          error={show("clubLatin")}
        >
          <input
            id="clubLatin"
            className={inputClass}
            value={clubLatin}
            onChange={(e) => {
              setClubLatin(e.target.value);
              setLatinAuto(false);
            }}
            onBlur={blur("clubLatin")}
            lang="en"
            maxLength={NAME_MAX}
            autoComplete="off"
            aria-invalid={invalid("clubLatin")}
            aria-describedby={describedBy("clubLatin", { hint: true, error: show("clubLatin") })}
          />
        </Field>

        <Field id="country" label="Country" hint="Where the club plays." error={show("country")}>
          <input
            id="country"
            className={`${inputClass} sm:max-w-80`}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            onBlur={blur("country")}
            list="country-options"
            maxLength={COUNTRY_MAX}
            autoComplete="off"
            placeholder="e.g. Japan"
            aria-invalid={invalid("country")}
            aria-describedby={describedBy("country", { hint: true, error: show("country") })}
          />
          <datalist id="country-options">
            {knownCountries.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
      </FormSection>

      {/* 4. Kit */}
      <FormSection n={4} id="sec-kit" title="The kit">
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr] sm:items-start">
          <Field id="year" label="Year" error={show("year")}>
            <input
              id="year"
              className={inputClass}
              value={year}
              onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
              onBlur={blur("year")}
              inputMode="numeric"
              autoComplete="off"
              placeholder={`${YEAR_MIN}–${YEAR_MAX}`}
              aria-invalid={invalid("year")}
              aria-describedby={describedBy("year", { error: show("year") })}
            />
          </Field>
          <div className="grid gap-1.5">
            <p className="font-semibold" id="era-label">
              Era
            </p>
            <output aria-labelledby="era-label" htmlFor="year" className="flex min-h-11 items-center text-lg font-semibold">
              {era ?? <span className="text-base font-normal text-ink-faint">Set from the year</span>}
            </output>
          </div>
        </div>

        <fieldset aria-describedby={describedBy("size", { error: show("size") })}>
          <legend className="mb-2 font-semibold">Size</legend>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <label key={s} className={`${radioChipClass} min-w-12 justify-center`}>
                <input
                  id={`size-${s}`}
                  type="radio"
                  name="size"
                  value={s}
                  checked={size === s}
                  onChange={() => setSize(s)}
                  className="sr-only"
                />
                {s}
              </label>
            ))}
          </div>
          <div className="mt-1.5">
            <FieldError id="size" error={show("size")} />
          </div>
        </fieldset>

        <fieldset aria-describedby={describedBy("condition", { error: show("condition") })}>
          <legend className="mb-2 font-semibold">Condition</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[...CONDITIONS].reverse().map((c) => (
              <label
                key={c}
                className="flex min-h-11 cursor-pointer gap-3 rounded-xl border-[1.5px] border-ink/20 bg-card p-3 hover:border-ink has-[:checked]:border-teal has-[:checked]:bg-teal/10 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal"
              >
                <input
                  id={`condition-${c}`}
                  type="radio"
                  name="condition"
                  value={c}
                  checked={condition === c}
                  onChange={() => setCondition(c)}
                  className="mt-1 h-5 w-5 shrink-0 accent-teal"
                />
                <ConditionMeter condition={c} withNote />
              </label>
            ))}
          </div>
          <div className="mt-1.5">
            <FieldError id="condition" error={show("condition")} />
          </div>
        </fieldset>

        <ColourGroup
          name="primary"
          legend="Main colour"
          value={primary || null}
          onChange={(v) => setPrimary(v ?? "")}
          error={show("primary")}
        />
        <ColourGroup
          name="secondary"
          legend="Second colour"
          optional
          value={secondary}
          onChange={setSecondary}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pattern" label="Pattern">
            <select
              id="pattern"
              className={inputClass}
              value={pattern}
              onChange={(e) => setPattern(e.target.value as KitPattern)}
            >
              {PATTERNS.map((p) => (
                <option key={p} value={p}>
                  {PATTERN_LABELS[p]}
                </option>
              ))}
            </select>
          </Field>
          <fieldset>
            <legend className="mb-1.5 font-semibold">Sleeves</legend>
            <div className="flex gap-2">
              {(["short", "long"] as const).map((s) => (
                <label key={s} className={radioChipClass}>
                  <input
                    type="radio"
                    name="sleeves"
                    value={s}
                    checked={sleeves === s}
                    onChange={() => setSleeves(s)}
                    className="sr-only"
                  />
                  {s === "short" ? "Short" : "Long"}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex items-center gap-4 rounded-xl bg-ink p-4 text-paper">
          <div aria-hidden="true" className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-paper/10">
            <KitArt
              art={{
                base: primary ? hexOf(primary) : "#d9d2c3",
                accent: secondary ? hexOf(secondary) : primary === "white" ? "#1f2f57" : "#f4f1ea",
                pattern,
                sleeves,
              }}
              uid="sell-preview"
              className="h-16 w-16"
            />
          </div>
          <div className="min-w-0" aria-live="polite">
            <p className="font-display text-xs uppercase tracking-widest text-mustard">This is what the try-on AI reads</p>
            <p className="mt-1 text-sm">
              {titlePreview ? (
                <>&ldquo;{titlePreview}&rdquo;</>
              ) : (
                <span className="text-paper/70">Add the year and main colour to see the description.</span>
              )}
            </p>
          </div>
        </div>
      </FormSection>

      {/* 5. Price and story */}
      <FormSection n={5} id="sec-price" title="Price and story">
        <Field
          id="price"
          label="Price (US dollars)"
          hint={`Whole dollars, from $${PRICE_MIN} to $${PRICE_MAX}.`}
          error={show("price")}
        >
          <div className="relative sm:max-w-48">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">
              $
            </span>
            <input
              id="price"
              className={`${inputClass} pl-7`}
              value={price}
              // Keep "." and "," so "12.50" gets an error instead of silently becoming 1250.
              onChange={(e) => setPrice(e.target.value.replace(/[\s$]/g, "").slice(0, 8))}
              onBlur={blur("price")}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={invalid("price")}
              aria-describedby={describedBy("price", { hint: true, error: show("price") })}
            />
          </div>
        </Field>

        <Field
          id="story"
          label="The story"
          hint="Where it's from, who wore it, and any marks or repairs. Honest details sell kits."
          error={show("story")}
        >
          <textarea
            id="story"
            className={`${inputClass} min-h-32 resize-y leading-relaxed`}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            onBlur={blur("story")}
            rows={5}
            aria-invalid={invalid("story")}
            aria-describedby={`${describedBy("story", { hint: true, error: show("story") })} story-count`}
          />
          <p
            id="story-count"
            className={`text-right text-xs ${story.length > STORY_MAX ? "font-semibold text-stamp" : "text-ink-faint"}`}
          >
            {story.length} / {STORY_MAX}
          </p>
        </Field>
      </FormSection>

      {/* 6. Confirm */}
      <FormSection n={6} id="sec-confirm" title="Publish">
        <div className="grid gap-1.5">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-ink/20 bg-card p-3 has-[:checked]:border-teal">
            <input
              id="attested"
              type="checkbox"
              checked={attested}
              onChange={(e) => setAttested(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-teal"
              aria-invalid={invalid("attested")}
              aria-describedby={describedBy("attested", { error: show("attested") })}
            />
            <span className="font-medium">I own this kit, I took these photos, and no people appear in them.</span>
          </label>
          <FieldError id="attested" error={show("attested")} />
        </div>
        <p className="text-sm text-ink-soft">
          Real club badges on your own kit are fine, no need to hide them. Please don&apos;t upload photos you found
          online or that someone else took.
        </p>
        <button type="submit" className={`${btnPrimary} w-full sm:w-auto sm:justify-self-start`} disabled={submitting}>
          {submitting ? "Publishing…" : "Publish my kit"}
        </button>
      </FormSection>
    </form>
  );
}

function ColourGroup({
  name,
  legend,
  value,
  onChange,
  optional,
  error,
}: {
  name: string;
  legend: string;
  value: KitColour | null;
  onChange: (v: KitColour | null) => void;
  optional?: boolean;
  error?: string | null;
}) {
  const options: { id: KitColour | null; label: string; hex: string | null }[] = [
    ...(optional ? [{ id: null, label: "None", hex: null }] : []),
    ...KIT_COLOURS.map((c) => ({ id: c.id as KitColour, label: c.label, hex: c.hex as string })),
  ];
  return (
    <fieldset aria-describedby={describedBy(name, { error })}>
      <legend className="mb-2 font-semibold">
        {legend}
        {optional && <span className="ml-1.5 text-sm font-normal text-ink-faint">(optional)</span>}
      </legend>
      <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3 sm:grid-cols-4">
        {options.map((o) => (
          <label key={o.id ?? "none"} className={`${radioChipClass} justify-start`}>
            <input
              id={`${name}-${o.id ?? "none"}`}
              type="radio"
              name={name}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className="h-5 w-5 shrink-0 rounded-full border-[1.5px] border-ink/30"
              style={
                o.hex
                  ? { background: o.hex }
                  : { background: "repeating-linear-gradient(45deg, #fffdf7 0 3px, #c8453b 3px 4px)" }
              }
            />
            {o.label}
          </label>
        ))}
      </div>
      <div className="mt-1.5">
        <FieldError id={name} error={error} />
      </div>
    </fieldset>
  );
}
