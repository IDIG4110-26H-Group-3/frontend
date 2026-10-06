import type { NewRule, Rule } from "../domain/Rule";

export interface RuleDto {
  id: string;
  trigger: string;
  actions: string[];
  enabled: boolean;
  kind: string;
  priority: string;
}

export interface CreateRuleRequest {
  trigger: string;
  actions: string[];
  priority: string;
}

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

export function toCreateRuleRequest(input: NewRule): CreateRuleRequest {
  return { trigger: input.trigger, actions: input.actions, priority: input.priority };
}
