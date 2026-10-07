import type { User, UserRole } from "../domain/User";

/** User as sent by the backend. */
export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: string;
}

/** Body of `POST /auth/login`. */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Response of `POST /auth/login`. */
export interface LoginResponse {
  /** Bearer token sent on every later request. */
  token: string;
  user: UserDto;
}

function roleOf(value: string): UserRole {
  return value === "OWNER" || value === "RESIDENT" ? value : "GUEST";
}

/**
 * Converts a user from the backend into the domain model.
 *
 * @param dto - User JSON from the backend.
 * @returns The user. Unknown `role` values become `GUEST`, the role with the
 * least access.
 */
export function toUser(dto: UserDto): User {
  return { id: dto.id, name: dto.name, email: dto.email, role: roleOf(dto.role) };
}
