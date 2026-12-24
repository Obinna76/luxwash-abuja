"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Send, X } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, checkImage, transformed } from "@/lib/cloudinary";
import type { IssueMessage } from "@/lib/issues";

const when = (t: { toDate(): Date } | null) =>
  t ? t.toDate().toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

/** One chat message, with its photo if it has one. */
export function MessageBubble({ message: m, mine }: { message: IssueMessage; mine: boolean }) {
  return (
    <li className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${mine ? "bg-brand-700 text-white" : "bg-white text-brand-900 shadow-sm"}`}>
        <p className={`text-[11px] font-semibold ${mine ? "text-white/70" : "text-brand-900/50"}`}>
          {m.by_role === "customer" ? m.by_name : `Lux-Wash · ${m.by_name}`} · {when(m.at)}
        </p>
        {m.image && (
          <a href={transformed(m.image, "f_auto,q_auto")} target="_blank" rel="noopener noreferrer" className="mt-2 block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={transformed(m.image, "c_fill,w_480,h_480,f_auto,q_auto")}
              alt="Attached photo"
              className="aspect-square w-52 max-w-full rounded-lg bg-brand-900/10 object-cover"
            />
          </a>
        )}
        {m.text && <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>}
      </div>
    </li>
  );
}

/**
 * Reply box with an optional photo. The photo is only uploaded when the message is sent.
 * `send` should throw if it fails, so the draft is kept.
 */
export function MessageComposer({
  placeholder,
  maxLength,
  upload,
  send,
}: {
  placeholder: string;
  maxLength: number;
  upload: (file: File) => Promise<string>;
  send: (text: string, image?: string) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Free the preview's memory when it is replaced, removed or the box closes.
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.preview);
  }, [photo]);

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = checkImage(file);
    setError(problem ?? "");
    if (!problem) setPhoto({ file, preview: URL.createObjectURL(file) });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (busy || (!body && !photo)) return;
    setBusy(true);
    setError("");
    try {
      const image = photo ? await upload(photo.file) : undefined;
      await send(body, image);
      setText("");
      setPhoto(null);
    } catch (err) {
      // Firestore errors carry a code; upload errors already have a readable message.
      const { code, message } = err as { code?: string; message?: string };
      setError(!code && message ? message : "Could not send your message. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      {photo && (
        <div className="flex items-center gap-3 rounded-lg border border-brand-900/10 bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.preview} alt="" className="h-14 w-14 shrink-0 rounded-md bg-brand-50 object-cover" />
          <p className="min-w-0 flex-1 truncate text-xs text-brand-900/65">{photo.file.name}</p>
          <button
            type="button"
            onClick={() => setPhoto(null)}
            disabled={busy}
            aria-label="Remove photo"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-brand-900/60 hover:bg-brand-50 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>
      )}
      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label="Attach a photo"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-brand-900/10 bg-white text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
        >
          <ImagePlus size={18} />
        </button>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={maxLength}
          rows={2}
          placeholder={placeholder}
          aria-label="Message"
          className="min-h-[2.75rem] min-w-0 flex-1 resize-none rounded-lg border border-brand-900/10 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
        />
        <button
          disabled={busy || (!text.trim() && !photo)}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          <span className="sr-only sm:not-sr-only">Send</span>
        </button>
      </div>
      <input ref={input} type="file" accept={ACCEPTED_IMAGE_TYPES} className="hidden" onChange={pick} />
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
