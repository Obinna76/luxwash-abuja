"use client";

import { useRef, useState } from "react";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";
import { getDb } from "@/lib/firebase";
import { useAvatar } from "@/lib/hooks";
import { uploadImage, transformed, ACCEPTED_IMAGE_TYPES } from "@/lib/cloudinary";
import { Avatar } from "./Avatar";
import { secondaryBtn } from "./dashboard/ui";

const AVATAR_TRANSFORM = "c_fill,g_auto,w_512,h_512,f_auto,q_auto";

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
    setBusy("upload");
    try {
      const url = await uploadImage(file, "avatar");
      await setDoc(doc(getDb(), "avatars", uid), { image: transformed(url, AVATAR_TRANSFORM), updated_at: serverTimestamp() });
      setMsg({ ok: true, text: "Profile photo updated." });
    } catch (err) {
      const code = (err as { code?: string }).code;
      setMsg({
        ok: false,
        text: code === "permission-denied" ? "Photo uploads are not enabled yet. Please contact support." : (err as Error).message || "Could not upload this photo. Please try another image.",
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

      <input ref={input} type="file" accept={ACCEPTED_IMAGE_TYPES} className="hidden" onChange={onFile} />
    </div>
  );
}
