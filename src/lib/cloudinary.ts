import { getFirebaseAuth } from "./firebase";

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = /^image\/(jpeg|png|webp|heic|heif)$/;

export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/heic";

/** Why a file can't be uploaded, or null if it can. */
export function checkImage(file: File): string | null {
  if (!ACCEPT.test(file.type)) return "Please choose a JPG, PNG, WebP or HEIC photo.";
  if (file.size > MAX_BYTES) return "That photo is larger than 8 MB. Please choose a smaller one.";
  return null;
}

/**
 * Uploads one image to Cloudinary through a server-issued signature.
 * `purpose` decides where it is stored; the server enforces the folder.
 */
export async function uploadImage(file: File, purpose: "avatar" | "issue" | "support" | "promotion", id?: string): Promise<string> {
  const problem = checkImage(file);
  if (problem) throw new Error(problem);

  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Please log in again.");
  const token = await user.getIdToken();

  const signRes = await fetch("/api/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ purpose, id }),
  });
  const s = await signRes.json();
  if (!signRes.ok) throw new Error(s.error ?? "Could not prepare the upload.");

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", s.apiKey);
  form.append("timestamp", String(s.timestamp));
  form.append("signature", s.signature);
  form.append("folder", s.folder);
  form.append("allowed_formats", s.allowed_formats);

  const up = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: "POST", body: form });
  const data = await up.json();
  if (!up.ok) throw new Error(data?.error?.message ?? "Upload failed. Please try again.");
  return data.secure_url as string;
}

/**
 * Cloudinary delivers the same stored image at any size. `transform` is inserted into the URL,
 * e.g. "c_fill,g_auto,w_512,h_512,f_auto,q_auto" for a square profile photo.
 */
export const transformed = (url: string, transform: string) => url.replace("/image/upload/", `/image/upload/${transform}/`);
