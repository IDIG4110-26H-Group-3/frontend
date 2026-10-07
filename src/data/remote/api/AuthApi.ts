import type { LoginRequest, LoginResponse, UserDto } from "../../model/dto/UserDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

/**
 * Backend calls for signing in and out.
 * Implemented by {@link HttpAuthApi} and the mock backend.
 */
export interface AuthApi {
  /**
   * Signs in with email and password.
   *
   * @param request - The user's credentials.
   * @returns A bearer token and the signed-in user. Rejects with
   * `UNAUTHORIZED` when the credentials are wrong.
   */
  login(request: LoginRequest): Promise<LoginResponse>;

  /** Ends the session on the backend. */
  logout(): Promise<void>;

  /**
   * Fetches the user that owns the current token.
   *
   * @returns The signed-in user. Rejects with `UNAUTHORIZED` if the token is
   * missing or expired.
   */
  me(): Promise<UserDto>;
}

/** {@link AuthApi} over HTTP. All methods reject with `AppError` on failure. */
export class HttpAuthApi implements AuthApi {
  /** @param http - Client used for the requests. */
  constructor(private readonly http: HttpClient) {}

  /** Sends `POST /auth/login`. See {@link AuthApi.login}. */
  login(request: LoginRequest) {
    return this.http.post<LoginResponse>(ApiEndpoints.LOGIN, request);
  }

  /** Sends `POST /auth/logout`. See {@link AuthApi.logout}. */
  logout() {
    return this.http.post<void>(ApiEndpoints.LOGOUT);
  }

  /** Sends `GET /auth/me`. See {@link AuthApi.me}. */
  me() {
    return this.http.get<UserDto>(ApiEndpoints.ME);
  }
}
