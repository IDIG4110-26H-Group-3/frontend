import type { CreateRuleRequest, RuleDto } from "../../model/dto/RuleDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

export interface RuleApi {
  getRules(): Promise<RuleDto[]>;
  createRule(request: CreateRuleRequest): Promise<RuleDto>;
  setEnabled(id: string, enabled: boolean): Promise<RuleDto>;
  deleteRule(id: string): Promise<void>;
}

export class HttpRuleApi implements RuleApi {
  constructor(private readonly http: HttpClient) {}
  getRules() {
    return this.http.get<RuleDto[]>(ApiEndpoints.RULES);
  }
  createRule(request: CreateRuleRequest) {
    return this.http.post<RuleDto>(ApiEndpoints.RULES, request);
  }
  setEnabled(id: string, enabled: boolean) {
    return this.http.patch<RuleDto>(ApiEndpoints.rule(id), { enabled });
  }
  deleteRule(id: string) {
    return this.http.delete<void>(ApiEndpoints.rule(id));
  }
}
