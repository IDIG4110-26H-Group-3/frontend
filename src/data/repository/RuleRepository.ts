import type { NewRule, Rule } from "../model/domain/Rule";
import { toCreateRuleRequest, toRule } from "../model/dto/RuleDto";
import type { RuleApi } from "../remote/api/RuleApi";
import { runCatching, type Result } from "@/util/Result";

/**
 * Automation rules for the UI. The rules themselves run on the backend.
 *
 * @remarks
 * Methods never reject. Failures come back as `{ ok: false, error }` with an `AppError`.
 */
export class RuleRepository {
  /** @param api - Backend calls for rules (HTTP or mock). */
  constructor(private readonly api: RuleApi) {}

  /**
   * Loads all rules.
   *
   * @returns Predefined and custom rules.
   */
  getRules(): Promise<Result<Rule[]>> {
    return runCatching(async () => (await this.api.getRules()).map(toRule));
  }

  /**
   * Creates a custom rule.
   *
   * @param input - Trigger, actions and priority from the "Create rule" dialog.
   * @returns The created rule.
   */
  createRule(input: NewRule): Promise<Result<Rule>> {
    return runCatching(async () => toRule(await this.api.createRule(toCreateRuleRequest(input))));
  }

  /**
   * Turns a rule on or off.
   *
   * @param id - Rule id.
   * @param enabled - `true` to turn it on.
   * @returns The updated rule.
   */
  setEnabled(id: string, enabled: boolean): Promise<Result<Rule>> {
    return runCatching(async () => toRule(await this.api.setEnabled(id, enabled)));
  }

  /**
   * Deletes a custom rule. Predefined rules can't be deleted, only turned off.
   *
   * @param id - Rule id.
   * @returns An empty success when the rule was deleted.
   */
  deleteRule(id: string): Promise<Result<void>> {
    return runCatching(() => this.api.deleteRule(id));
  }
}
