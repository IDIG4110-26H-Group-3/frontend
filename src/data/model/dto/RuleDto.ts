import type { NewRule, Rule } from "../domain/Rule";

/** Automation rule as sent by the backend. */
export interface RuleDto {
  id: string;
  trigger: string;
  actions: string[];
  enabled: boolean;
  kind: string;
  priority: string;
}

/** Body of `POST /rules`. */
export interface CreateRuleRequest {
  trigger: string;
  actions: string[];
  priority: string;
}

/**
 * Converts a rule from the backend into the domain model.
 *
 * @param dto - Rule JSON from the backend.
 * @returns The rule. `kind` is `CUSTOM` unless the backend says `PREDEFINED`,
 * and `priority` is `NORMAL` unless the backend says `CRITICAL`.
 */
export function toRule(dto: RuleDto): Rule {
  return {
    id: dto.id,
    trigger: dto.trigger,
    actions: dto.actions,
    enabled: dto.enabled,
    kind: dto.kind === "PREDEFINED" ? "PREDEFINED" : "CUSTOM",
    priority: dto.priority === "CRITICAL" ? "CRITICAL" : "NORMAL",
  };
}

/**
 * Builds the request body for creating a rule.
 *
 * @param input - What the user entered in the "Create rule" dialog.
 * @returns Body for `POST /rules`.
 */
export function toCreateRuleRequest(input: NewRule): CreateRuleRequest {
  return { trigger: input.trigger, actions: input.actions, priority: input.priority };
}
