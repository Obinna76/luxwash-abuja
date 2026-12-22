export const business = {
  name: "Lux-Wash Abuja",
  tagline: "Fresh. Folded. Delivered.",
  phoneDisplay: "0701 407 3457",
  phoneTel: "+2347014073457",
  whatsapp: "2347014073457",
  email: "luxwashcode@gmail.com",
  address: "Durumi New Site, after God's International Church, Abuja",
  bank: {
    accountName: "Lux-Wash Abuja – Enterprise",
    accountNumber: "6808359860",
    bankName: "Moniepoint MFB",
  },
};

export function whatsappLink(message: string) {
  return `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(message)}`;
}

/** Opens a WhatsApp chat with a customer. Converts Nigerian numbers (0701…) to international format. */
export function whatsappTo(phone: string, message: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = `234${d.slice(1)}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(message)}`;
}

export type Plan = {
  id: "basic" | "standard" | "premium";
  name: string;
  price: number;
  itemsMin: number;
  itemsMax: number;
  popular?: boolean;
  blurb: string;
  perks: string[];
};

export const plans: Plan[] = [
  {
    id: "basic",
    name: "Basic",
    price: 20000,
    itemsMin: 15,
    itemsMax: 20,
    blurb: "For individuals and small households.",
    perks: [
      "15–20 items every week",
      "Free pickup & delivery",
      "Track every item by tag code",
    ],
  },
  {
    id: "standard",
    name: "Standard",
    price: 45000,
    itemsMin: 20,
    itemsMax: 40,
    popular: true,
    blurb: "Our best fit for busy families.",
    perks: [
      "20–40 items every week",
      "Free pickup & delivery",
      "Track every item by tag code",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: 100000,
    itemsMin: 40,
    itemsMax: 100,
    blurb: "For large homes and heavy laundry loads.",
    perks: [
      "40–100 items every week",
      "Free pickup & delivery",
      "Track every item by tag code",
    ],
  },
];

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export const steps = [
  {
    title: "We pick up",
    text: "Message us or request a pickup. We collect your laundry from your door.",
  },
  {
    title: "We wash & fold",
    text: "Every item gets a tag code and is washed, dried, ironed and neatly folded.",
  },
  {
    title: "We deliver",
    text: "Fresh clothes come back to you. Follow each item's status from your account.",
  },
];

export const statuses = [
  "Received",
  "Washing",
  "Drying / Ironing",
  "Ready",
  "Out for delivery",
  "Delivered",
];
