import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState, useViewModel } from "@/viewmodel/base/useViewModel";
import { RulesViewModel, countActive } from "@/viewmodel/RulesViewModel";
import { TopBar } from "../../components/layout/TopBar";
import { Icon } from "../../components/common/Icon";
import { ActionErrorBanner } from "../../components/common/ActionErrorBanner";
import { LoadingState } from "../../components/states/LoadingState";
import { ErrorStateWithRetry } from "../../components/states/ErrorStateWithRetry";
import { EmptyState } from "../../components/states/EmptyState";
import { RuleCard } from "./components/RuleCard";
import { CreateRuleDialog } from "./components/CreateRuleDialog";
import "./RulesScreen.css";

export function RulesScreen() {
  const { repositories } = useAppContainer();
  const viewModel = useViewModel(() => new RulesViewModel(repositories.rules));
  const state = useUiState(viewModel);
  const { active, disabled } = countActive(state.rules);

  return (
    <>
      <TopBar
        title="Rules & automation"
        subtitle={`${active} active rules · ${disabled} turned off`}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => viewModel.openCreateDialog()}>
            <Icon name="plus" size={14} /> Create rule
          </button>
        }
      />
      <div className="screen-body">
        <ActionErrorBanner message={state.isCreateDialogOpen ? null : state.actionError} onDismiss={() => viewModel.clearActionError()} />
        {state.isLoading && state.rules.length === 0 ? (
          <LoadingState />
        ) : state.errorMessage ? (
          <ErrorStateWithRetry message={state.errorMessage} onRetry={() => void viewModel.load()} />
        ) : state.rules.length === 0 ? (
          <EmptyState title="No rules yet" message="Create a rule to let the house react on its own, for example turning on lights when motion is detected." />
        ) : (
          <ul className="rule-list">
            {state.rules.map((rule) => (
              <RuleCard
                key={rule.id}
                rule={rule}
                pending={state.pendingIds.includes(rule.id)}
                onToggle={() => void viewModel.toggleRule(rule.id)}
                onDelete={() => void viewModel.deleteRule(rule.id)}
              />
            ))}
          </ul>
        )}
      </div>

      {state.isCreateDialogOpen && (
        <CreateRuleDialog
          isSaving={state.isSaving}
          errorMessage={state.actionError}
          onCancel={() => viewModel.closeCreateDialog()}
          onSubmit={(input) => void viewModel.createRule(input)}
        />
      )}
    </>
  );
}
