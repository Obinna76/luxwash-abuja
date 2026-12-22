"use client";

import { useRef, useState } from "react";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useAvatar } from "@/lib/hooks";
import { Avatar } from "./Avatar";
import { secondaryBtn } from "./dashboard/ui";

const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const OUTPUT_PX = 256;

/** Centre-crops an image file to a square and returns a compressed JPEG data URL. */
async function toAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = OUTPUT_PX;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not process this image.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, OUTPUT_PX, OUTPUT_PX);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function PhotoUploader({ uid, name }: { uid: string; name: string }) {
  const current = useAvatar(uid);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"" | "upload" | "remove">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg(null);
    if (!file.type.startsWith("image/")) return setMsg({ ok: false, text: "Please choose an image file (JPG, PNG or WebP)." });
    if (file.size > MAX_INPUT_BYTES) return setMsg({ ok: false, text: "That image is larger than 10 MB. Please choose a smaller one." });
    setBusy("upload");
    try {
      const image = await toAvatarDataUrl(file);
      await setDoc(doc(getDb(), "avatars", uid), { image, updated_at: serverTimestamp() });
      setMsg({ ok: true, text: "Profile photo updated." });
    } catch (err) {
      const code = (err as { code?: string }).code;
      setMsg({
        ok: false,
        text: code === "permission-denied" ? "Photo uploads are not enabled yet. Please contact support." : "Could not upload this photo. Please try another image.",
      });
    }
    setBusy("");
  }

  async function remove() {
    setBusy("remove");
    setMsg(null);
    try {
      await deleteDoc(doc(getDb(), "avatars", uid));
      setMsg({ ok: true, text: "Profile photo removed." });
    } catch {
      setMsg({ ok: false, text: "Could not remove the photo. Please try again." });
    }
    setBusy("");
  }

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={!!busy}
        aria-label="Change profile photo"
        className="group relative rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
      >
        <Avatar uid={uid} name={name} size={96} className="ring-4 ring-white shadow-card" />
        <span className="absolute inset-0 grid place-items-center rounded-full bg-brand-900/50 text-white opacity-0 transition group-hover:opacity-100">
          {busy === "upload" ? <Loader2 size={22} className="animate-spin" /> : <Camera size={22} />}
        </span>
        <span className="absolute bottom-0.5 right-0.5 grid h-8 w-8 place-items-center rounded-full bg-brand-700 text-white ring-4 ring-white sm:hidden">
          <Camera size={14} />
        </span>
      </button>

      <div className="text-center sm:text-left">
        <p className="text-sm font-semibold text-brand-900">Profile photo</p>
        <p className="mt-0.5 text-xs text-brand-900/55">JPG, PNG or WebP. It will be cropped to a square.</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <button type="button" onClick={() => input.current?.click()} disabled={!!busy} className={secondaryBtn}>
            {busy === "upload" ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {current ? "Change photo" : "Upload photo"}
          </button>
          {current && (
            <button
              type="button"
              onClick={remove}
              disabled={!!busy}
              className={`${secondaryBtn} text-red-600 hover:bg-red-50`}
            >
              {busy === "remove" ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} Remove
            </button>
          )}
        </div>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={`mt-2 text-xs font-semibold ${msg.ok ? "text-leaf-600" : "text-red-600"}`}>
            {msg.text}
          </p>
        )}
      </div>

      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
    </div>
  );
}
