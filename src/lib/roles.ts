export type Role = "customer" | "admin" | "accountant";

export type Profile = {
  name: string;
  phone: string;
  email: string;
  address?: string;
  role: Role;
};

export const homeFor = (role: Role) => (role === "customer" ? "/dashboard" : "/admin");
