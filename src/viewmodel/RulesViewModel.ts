import type { NewRule, Rule } from "@/data/model/domain/Rule";
import type { RuleRepository } from "@/data/repository/RuleRepository";
import { ViewModel } from "./base/ViewModel";

export interface RulesUiState {
  rules: Rule[];
  pendingIds: string[];
  isLoading: boolean;
  errorMessage: string | null;
  actionError: string | null;
  isCreateDialogOpen: boolean;
  isSaving: boolean;
}

export class RulesViewModel extends ViewModel<RulesUiState> {
  constructor(private readonly repo: RuleRepository) {
    super({
      rules: [],
      pendingIds: [],
      isLoading: true,
      errorMessage: null,
      actionError: null,
      isCreateDialogOpen: false,
      isSaving: false,
    });
  }

  protected onStart(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.update((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const result = await this.repo.getRules();
    this.update((s) =>
      result.ok
        ? { ...s, rules: result.value, isLoading: false }
        : { ...s, isLoading: false, errorMessage: result.error.userMessage },
    );
  }

  async toggleRule(id: string): Promise<void> {
    const rule = this.state.rules.find((r) => r.id === id);
    if (!rule || this.state.pendingIds.includes(id)) return;
    const enabled = !rule.enabled;
    this.update((s) => ({
      ...s,
      actionError: null,
      pendingIds: [...s.pendingIds, id],
      rules: s.rules.map((r) => (r.id === id ? { ...r, enabled } : r)),
    }));
    const result = await this.repo.setEnabled(id, enabled);
    this.update((s) => ({
      ...s,
      pendingIds: s.pendingIds.filter((p) => p !== id),
      rules: s.rules.map((r) => (r.id === id ? (result.ok ? result.value : rule) : r)),
      actionError: result.ok ? null : `Couldn't ${enabled ? "turn on" : "turn off"} the rule. ${result.error.userMessage}`,
    }));
  }

  async deleteRule(id: string): Promise<void> {
    this.update((s) => ({ ...s, pendingIds: [...s.pendingIds, id], actionError: null }));
    const result = await this.repo.deleteRule(id);
    this.update((s) => ({
      ...s,
      pendingIds: s.pendingIds.filter((p) => p !== id),
      rules: result.ok ? s.rules.filter((r) => r.id !== id) : s.rules,
      actionError: result.ok ? null : `Couldn't delete the rule. ${result.error.userMessage}`,
    }));
  }

  openCreateDialog(): void {
    this.update((s) => ({ ...s, isCreateDialogOpen: true, actionError: null }));
  }

  closeCreateDialog(): void {
    this.update((s) => ({ ...s, isCreateDialogOpen: false }));
  }

  async createRule(input: NewRule): Promise<void> {
    if (!input.trigger || input.actions.length === 0) {
      this.update((s) => ({ ...s, actionError: "Choose a trigger and at least one action." }));
      return;
    }
    this.update((s) => ({ ...s, isSaving: true, actionError: null }));
    const result = await this.repo.createRule(input);
    this.update((s) =>
      result.ok
        ? { ...s, isSaving: false, isCreateDialogOpen: false, rules: [...s.rules, result.value] }
        : { ...s, isSaving: false, actionError: `Couldn't create the rule. ${result.error.userMessage}` },
    );
  }

  clearActionError(): void {
    this.update((s) => ({ ...s, actionError: null }));
  }
}

export function countActive(rules: Rule[]): { active: number; disabled: number } {
  const active = rules.filter((r) => r.enabled).length;
  return { active, disabled: rules.length - active };
}
