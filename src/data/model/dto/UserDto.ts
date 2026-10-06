import type { User, UserRole } from "../domain/User";

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserDto;
}

function roleOf(value: string): UserRole {
  return value === "OWNER" || value === "RESIDENT" ? value : "GUEST";
}

export function toUser(dto: UserDto): User {
  return { id: dto.id, name: dto.name, email: dto.email, role: roleOf(dto.role) };
}
