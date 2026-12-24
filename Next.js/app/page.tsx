"use client";

import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const sampleCaptions = [
  {
    tag: "01",
    mood: "A little poetic",
    text: "Collecting the little moments that feel like everything.",
  },
  {
    tag: "02",
    mood: "Easygoing",
    text: "Proof that the best plans are the ones you make along the way.",
  },
  {
    tag: "03",
    mood: "Main character",
    text: "Somewhere between the view and the version of me I’m becoming.",
  },
  {
    tag: "04",
    mood: "Short & sweet",
    text: "A good day, kept forever.",
  },
  {
    tag: "05",
    mood: "Playful",
    text: "Currently accepting applications for more days like this.",
  },
];

type SelectedMedia = {
  file: File;
  previewUrl: string;
};

type CreditState =
  | "loading"
  | "signed-out"
  | "ready"
  | "missing"
  | "error"
  | "unconfigured";

type GenerationResult = {
  captions: string[];
  credits_remaining: number;
};

function isGenerationResult(value: unknown): value is GenerationResult {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;

  return (
    Array.isArray(result.captions) &&
    result.captions.length === 5 &&
    result.captions.every((caption) => typeof caption === "string") &&
    typeof result.credits_remaining === "number"
  );
}

function UploadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M12 15.5V4m0 0L7.8 8.2M12 4l4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CopyIcon({ copied }: { copied: boolean }) {
  return copied ? (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path d="m4.5 10.2 3.4 3.3 7.6-7.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <rect x="7" y="6" width="9" height="10" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12.5 6V4.8A1.8 1.8 0 0 0 10.7 3H5.8A1.8 1.8 0 0 0 4 4.8v6.4A1.8 1.8 0 0 0 5.8 13H7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function HomePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState<SelectedMedia | null>(null);
  const [description, setDescription] = useState("");
  const [captions, setCaptions] = useState(sampleCaptions);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [copyError, setCopyError] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [creditState, setCreditState] = useState<CreditState>(() =>
    isSupabaseConfigured() ? "loading" : "unconfigured",
  );
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (media) URL.revokeObjectURL(media.previewUrl);
    };
  }, [media]);

  useEffect(() => {
    const client = createClient();
    if (!client) return;

    let cancelled = false;

    async function loadCredits(
      supabaseClient: NonNullable<ReturnType<typeof createClient>>,
    ) {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabaseClient.auth.getUser();

        if (cancelled) return;
        if (userError) {
          if (userError.name === "AuthSessionMissingError") {
            setCreditState("signed-out");
            return;
          }
          console.error("Could not verify the current Supabase user.", userError);
          setCreditState("error");
          return;
        }
        if (!user) {
          setCreditState("signed-out");
          return;
        }

        const { data, error } = await supabaseClient
          .from("user_usage")
          .select("usage_count")
          .eq("user_id", user.id)
          .maybeSingle();

        if (cancelled) return;
        if (error) {
          console.error("Could not load the user's credit usage.", error);
          setCreditState("error");
          return;
        }
        if (!data) {
          setCreditState("missing");
          return;
        }

        setCreditsRemaining(Math.max(0, 15 - data.usage_count));
        setCreditState("ready");
      } catch (error) {
        if (cancelled) return;
        console.error("Could not load Supabase credits.", error);
        setCreditState("error");
      }
    }

    void loadCredits(client);
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setCreditsRemaining(null);
        setCreditState("signed-out");
      } else if (event === "SIGNED_IN" && session?.user) {
        setCreditState("loading");
        queueMicrotask(() => void loadCredits(client));
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  function selectMedia(file?: File) {
    setUploadError("");
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setUploadError("Please choose an image or video file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Please choose a file smaller than 10 MB.");
      return;
    }
    if (media) URL.revokeObjectURL(media.previewUrl);
    setMedia({ file, previewUrl: URL.createObjectURL(file) });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    selectMedia(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    selectMedia(event.dataTransfer.files[0]);
  }

  async function generateCaptions() {
    setGenerationError("");
    if (media && !media.file.type.startsWith("image/")) {
      setGenerationError("Video previews aren’t analyzed yet. Remove the video or choose an image.");
      return;
    }

    if (!description.trim() && !media) {
      setGenerationError("Add a description or upload an image to generate captions.");
      return;
    }

    const formData = new FormData();
    formData.set("description", description);
    if (media) formData.set("image", media.file);

    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate-caption", {
        method: "POST",
        body: formData,
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        if (response.status === 401) setCreditState("signed-out");
        if (response.status === 429) {
          setCreditsRemaining(0);
          setCreditState("ready");
        }
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Could not generate captions. Please try again.";
        setGenerationError(message);
        return;
      }

      if (!isGenerationResult(result)) {
        throw new Error("The caption service returned an unexpected response.");
      }

      setCaptions(
        result.captions.map((text, index) => ({
          tag: String(index + 1).padStart(2, "0"),
          mood: "Gemini idea",
          text,
        })),
      );
      setCreditsRemaining(result.credits_remaining);
      setCreditState("ready");
      setHasGenerated(true);
    } catch (error) {
      console.error("Could not request generated captions.", error);
      setGenerationError(
        error instanceof Error ? error.message : "Could not generate captions. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function copyCaption(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyError("");
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1800);
    } catch (error) {
      console.error("Could not copy caption to clipboard.", error);
      setCopyError("Clipboard access is unavailable. Select and copy the caption text instead.");
    }
  }

  return (
    <main className="relative min-h-[calc(100vh-76px)] overflow-hidden">
      <div aria-hidden="true" className="soft-orb pointer-events-none absolute -top-32 left-1/2 h-[500px] w-[850px] -translate-x-1/2" />
      <div aria-hidden="true" className="dot-grid pointer-events-none absolute right-[8%] top-24 hidden h-28 w-28 opacity-50 lg:block" />

      <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-14 sm:px-8 sm:pt-[72px]">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e9e4f6] bg-white/80 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6c59b7] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9a78ef]" />
            Your next caption starts here
          </div>
          <h1 className="text-[42px] font-semibold leading-[1.08] tracking-[-0.06em] text-ink sm:text-[62px]">
            Make every post
            <br className="hidden sm:block" />{" "}
            <span className="bg-gradient-to-r from-[#ed7d9d] via-[#aa6bd1] to-[#6856d9] bg-clip-text text-transparent">
              say a little more.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-7 text-muted sm:text-[17px]">
            Bring the photo, the feeling, or just a few words. We’ll help you find the caption that feels like you.
          </p>
          <div className="mt-5 flex justify-center" aria-live="polite">
            {creditState === "ready" && (
              <span className="rounded-full border border-[#e5defb] bg-white/80 px-4 py-2 text-[12px] font-semibold text-[#6c55c5] shadow-sm">
                {creditsRemaining} of 15 free credits left
              </span>
            )}
            {creditState === "loading" && (
              <span className="text-xs text-[#918d99]">Checking your free credits…</span>
            )}
            {creditState === "signed-out" && (
              <p className="text-xs text-[#77747f]">
                <Link href="/login" className="font-semibold text-accent hover:underline">
                  Sign in or create an account
                </Link>{" "}
                to track your 15 free credits.
              </p>
            )}
            {creditState === "unconfigured" && (
              <p className="text-xs text-[#77747f]">
                Connect Supabase to enable accounts and credit tracking.{" "}
                <Link href="/login" className="font-semibold text-accent hover:underline">
                  Set up sign-in
                </Link>
              </p>
            )}
            {creditState === "missing" && (
              <p role="alert" className="text-xs text-amber-700">
                Your usage record is missing. Run the user_usage SQL in Supabase, then reload.
              </p>
            )}
            {creditState === "error" && (
              <p role="alert" className="text-xs text-red-600">
                Unable to load credits. Check the Supabase table and its read policy.
              </p>
            )}
          </div>
        </div>

        <div className="mx-auto mt-11 grid max-w-5xl gap-5 lg:grid-cols-[1.02fr_0.98fr]">
          <section aria-labelledby="upload-title" className="rounded-[24px] border border-[#ece9f1] bg-white p-5 shadow-card sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#898591]">Step 01 · Your post</p>
                <h2 id="upload-title" className="mt-2 text-[20px] font-semibold tracking-[-0.04em] text-ink">
                  Start with your moment
                </h2>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3efff] text-[#765be0]">
                <UploadIcon />
              </span>
            </div>

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative flex min-h-[210px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-dashed transition ${
                isDragging ? "border-accent bg-[#f6f3ff]" : "border-[#dcd7e7] bg-[#fbfaff]"
              }`}
            >
              {media ? (
                <>
                  {media.file.type.startsWith("video/") ? (
                    <video
                      src={media.previewUrl}
                      controls
                      className="absolute inset-0 h-full w-full object-contain"
                      aria-label={`Preview of ${media.file.name}`}
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={media.previewUrl} alt={`Preview of ${media.file.name}`} className="absolute inset-0 h-full w-full object-contain" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(media.previewUrl);
                      setMedia(null);
                    }}
                    className="absolute right-3 top-3 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-black/80"
                  >
                    Remove
                  </button>
                </>
              ) : (
                <>
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#826ae2] shadow-sm">
                    <UploadIcon />
                  </span>
                  <p className="text-sm font-semibold text-[#363340]">Drop your photo or video here</p>
                  <p className="mt-1.5 text-xs text-[#96929e]">JPEG, PNG, WebP or video · up to 10 MB</p>
                </>
              )}
            </div>

            <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileChange} className="sr-only" aria-label="Choose an image or video" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#7357e8] px-4 py-3.5 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(115,87,232,0.2)] transition hover:-translate-y-0.5 hover:bg-[#6245d7] focus:outline-none focus:ring-4 focus:ring-[#e5dfff]"
            >
              <UploadIcon />
              Upload Post or Reel to Get Best Captions
            </button>
            {uploadError && <p role="alert" className="mt-2 text-sm text-red-600">{uploadError}</p>}

            <label htmlFor="post-description" className="mb-2 mt-6 block text-[13px] font-semibold text-[#363340]">
              What’s the story behind it? <span className="font-normal text-[#9995a1]">(optional)</span>
            </label>
            <textarea
              id="post-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={240}
              placeholder="A sunset in Lisbon, a much-needed weekend away, my new favorite coffee spot..."
              className="min-h-[94px] w-full resize-y rounded-xl border border-[#e7e4ec] bg-white px-3.5 py-3 text-[13px] leading-6 text-ink outline-none transition placeholder:text-[#aaa6b1] focus:border-[#a994f5] focus:ring-4 focus:ring-[#f0ecff]"
            />
            <p className="mt-1.5 text-right text-[11px] text-[#a19da8]">{description.length}/240</p>
            <button
              type="button"
              onClick={() => void generateCaptions()}
              disabled={
                isGenerating ||
                creditState !== "ready" ||
                creditsRemaining === 0 ||
                (!description.trim() && !media)
              }
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e6e0f6] bg-white px-4 py-3 text-[13px] font-semibold text-[#6c55c5] transition hover:bg-[#f8f6ff] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isGenerating ? "Writing your captions…" : "Generate 5 captions"}
            </button>
            {generationError && (
              <p role="alert" className="mt-2 text-sm leading-5 text-red-600">
                {generationError}
              </p>
            )}
          </section>

          <section aria-labelledby="captions-title" className="rounded-[24px] border border-[#ece9f1] bg-white p-5 shadow-card sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#898591]">Step 02 · Pick your words</p>
                <h2 id="captions-title" className="mt-2 text-[20px] font-semibold tracking-[-0.04em] text-ink">
                  {hasGenerated ? "Fresh caption ideas" : "A few ways to say it"}
                </h2>
                <p className="mt-1 text-[12px] text-muted">A little inspiration for your next post.</p>
              </div>
              <span className="rounded-full bg-[#f5f2ff] px-2.5 py-1 text-[11px] font-semibold text-[#7259d4]">5 ideas</span>
            </div>

            <div className="space-y-2.5">
              {captions.map((caption, index) => (
                <article key={caption.tag} className="group rounded-[15px] border border-[#efedf2] bg-white px-3.5 py-3 transition hover:border-[#d8cffb] hover:bg-[#fcfbff] sm:px-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9995a1]">
                      <span className="text-[#b1a6dd]">{caption.tag}</span>
                      <span className="h-1 w-1 rounded-full bg-[#cbc6d4]" />
                      {caption.mood}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyCaption(caption.text, index)}
                      aria-label={copiedIndex === index ? "Caption copied" : "Copy caption"}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        copiedIndex === index
                          ? "bg-[#edfaf3] text-[#2b9560]"
                          : "bg-[#f6f4f9] text-[#77727f] hover:bg-[#eee9ff] hover:text-[#6850cd]"
                      }`}
                    >
                      <CopyIcon copied={copiedIndex === index} />
                      {copiedIndex === index ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="mt-2 text-[13px] leading-[1.55] text-[#35323e]">{caption.text}</p>
                </article>
              ))}
            </div>
            {copyError && <p role="alert" className="mt-3 text-xs leading-5 text-red-600">{copyError}</p>}
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f9f8fb] px-3.5 py-3 text-[11px] leading-5 text-[#898591]">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#866ee1]">i</span>
              {hasGenerated
                ? "Made for your post, with hashtags included."
                : "Sample captions are placeholders. Generate to get ideas for your post."}
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[11px] font-medium text-[#918d99]">
          <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#81cba5]" /> No account needed to try</span>
          <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ae99ef]" /> Your uploads stay yours</span>
          <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#f2b77f]" /> Made for the moments you share</span>
        </div>
      </section>
    </main>
  );
}
