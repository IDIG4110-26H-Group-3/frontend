/** Role-based access control from report section 6.3.2. */
export type UserRole = "OWNER" | "RESIDENT" | "GUEST";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  OWNER: "Owner",
  RESIDENT: "Resident",
  GUEST: "Guest",
};

/**
 * Builds the initials shown in the user's avatar.
 *
 * @param name - Full name, e.g. `"Navn Navnsen"`.
 * @returns Up to two upper-case initials, e.g. `"NN"`. Empty if `name` is blank.
 *
 * @example
 * ```ts
 * initialsOf("ada lovelace byron"); // "AL"
 * ```
 */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
