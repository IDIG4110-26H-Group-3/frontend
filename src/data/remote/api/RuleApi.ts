import type { CreateRuleRequest, RuleDto } from "../../model/dto/RuleDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

/**
 * Backend calls for automation rules.
 * Implemented by {@link HttpRuleApi} and the mock backend.
 */
export interface RuleApi {
  /**
   * Fetches all automation rules, predefined and custom.
   *
   * @returns All rules.
   */
  getRules(): Promise<RuleDto[]>;

  /**
   * Creates a custom rule.
   *
   * @param request - Trigger, actions and priority.
   * @returns The created rule.
   */
  createRule(request: CreateRuleRequest): Promise<RuleDto>;

  /**
   * Turns a rule on or off.
   *
   * @param id - Rule id.
   * @param enabled - `true` to turn it on.
   * @returns The updated rule.
   */
  setEnabled(id: string, enabled: boolean): Promise<RuleDto>;

  /**
   * Deletes a custom rule. Rejects with `VALIDATION` for predefined rules,
   * which can only be turned off.
   *
   * @param id - Rule id.
   */
  deleteRule(id: string): Promise<void>;
}

/** {@link RuleApi} over HTTP. All methods reject with `AppError` on failure. */
export class HttpRuleApi implements RuleApi {
  /** @param http - Client used for the requests. */
  constructor(private readonly http: HttpClient) {}

  /** Sends `GET /rules`. See {@link RuleApi.getRules}. */
  getRules() {
    return this.http.get<RuleDto[]>(ApiEndpoints.RULES);
  }

  /** Sends `POST /rules`. See {@link RuleApi.createRule}. */
  createRule(request: CreateRuleRequest) {
    return this.http.post<RuleDto>(ApiEndpoints.RULES, request);
  }

  /** Sends `PATCH /rules/{id}`. See {@link RuleApi.setEnabled}. */
  setEnabled(id: string, enabled: boolean) {
    return this.http.patch<RuleDto>(ApiEndpoints.rule(id), { enabled });
  }

  /** Sends `DELETE /rules/{id}`. See {@link RuleApi.deleteRule}. */
  deleteRule(id: string) {
    return this.http.delete<void>(ApiEndpoints.rule(id));
  }
}
