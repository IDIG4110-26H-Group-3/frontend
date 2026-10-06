import type { NewRule, Rule } from "../model/domain/Rule";
import { toCreateRuleRequest, toRule } from "../model/dto/RuleDto";
import type { RuleApi } from "../remote/api/RuleApi";
import { runCatching, type Result } from "@/util/Result";

export class RuleRepository {
  constructor(private readonly api: RuleApi) {}

  getRules(): Promise<Result<Rule[]>> {
    return runCatching(async () => (await this.api.getRules()).map(toRule));
  }

  createRule(input: NewRule): Promise<Result<Rule>> {
    return runCatching(async () => toRule(await this.api.createRule(toCreateRuleRequest(input))));
  }

  setEnabled(id: string, enabled: boolean): Promise<Result<Rule>> {
    return runCatching(async () => toRule(await this.api.setEnabled(id, enabled)));
  }

  deleteRule(id: string): Promise<Result<void>> {
    return runCatching(() => this.api.deleteRule(id));
  }
}
