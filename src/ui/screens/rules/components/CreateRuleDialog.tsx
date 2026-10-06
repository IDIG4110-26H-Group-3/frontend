import { useState, type FormEvent } from "react";
import { ACTION_OPTIONS, TRIGGER_OPTIONS, type NewRule, type RulePriority } from "@/data/model/domain/Rule";
import { Dialog } from "../../../components/common/Dialog";

export function CreateRuleDialog({
  isSaving,
  errorMessage,
  onCancel,
  onSubmit,
}: {
  isSaving: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onSubmit: (input: NewRule) => void;
}) {
  const [trigger, setTrigger] = useState(TRIGGER_OPTIONS[0]!);
  const [actions, setActions] = useState<string[]>([]);
  const [priority, setPriority] = useState<RulePriority>("NORMAL");

  const toggleAction = (action: string) =>
    setActions((current) => (current.includes(action) ? current.filter((a) => a !== action) : [...current, action]));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ trigger, actions, priority });
  };

  return (
    <Dialog title="Create rule" onClose={onCancel}>
      <form onSubmit={submit} noValidate>
        <label className="field">
          When this happens
          <select value={trigger} onChange={(e) => setTrigger(e.target.value)}>
            {TRIGGER_OPTIONS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <fieldset className="field" style={{ border: "none", padding: 0, margin: "0 0 12px" }}>
          <legend style={{ marginBottom: 6 }}>Do this</legend>
          <div className="check-list">
            {ACTION_OPTIONS.map((action) => (
              <label key={action}>
                <input type="checkbox" checked={actions.includes(action)} onChange={() => toggleAction(action)} />
                {action}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          Priority
          <select value={priority} onChange={(e) => setPriority(e.target.value as RulePriority)}>
            <option value="NORMAL">Normal</option>
            <option value="CRITICAL">Critical (runs on the local server even when offline)</option>
          </select>
        </label>
        {errorMessage && (
          <div className="banner" role="alert">
            {errorMessage}
          </div>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? "Creating…" : "Create rule"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
