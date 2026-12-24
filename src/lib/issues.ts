import type { Timestamp } from "firebase/firestore";

export const ISSUE_CATEGORIES = [
  "Stain not removed",
  "Damaged or torn",
  "Shrunk or stretched",
  "Colour bleeding or faded",
  "Missing button or trim",
  "Item missing",
  "Other",
] as const;

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];
export type IssueStatus = "open" | "resolved";

export type Issue = {
  id: string;
  customer_id: string;
  customer_name: string;
  item_id: string;
  tag_code: string;
  item_type: string;
  category: IssueCategory;
  description: string;
  photos: string[];
  status: IssueStatus;
  created_by_name: string;
  created_at: Timestamp | null;
  updated_at: Timestamp | null;
};

export type IssueMessage = {
  id: string;
  text: string; // may be empty when there is a photo
  image?: string; // Cloudinary link
  by_uid: string;
  by_name: string;
  by_role: "customer" | "admin" | "accountant";
  at: Timestamp | null;
};

export const MAX_ISSUE_PHOTOS = 3;
