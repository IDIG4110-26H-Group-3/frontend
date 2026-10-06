import type { LoginRequest, LoginResponse, UserDto } from "../../model/dto/UserDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

export interface AuthApi {
  login(request: LoginRequest): Promise<LoginResponse>;
  logout(): Promise<void>;
  me(): Promise<UserDto>;
}

export class HttpAuthApi implements AuthApi {
  constructor(private readonly http: HttpClient) {}
  login(request: LoginRequest) {
    return this.http.post<LoginResponse>(ApiEndpoints.LOGIN, request);
  }
  logout() {
    return this.http.post<void>(ApiEndpoints.LOGOUT);
  }
  me() {
    return this.http.get<UserDto>(ApiEndpoints.ME);
  }
}
