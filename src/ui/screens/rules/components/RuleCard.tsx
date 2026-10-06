import type { Rule } from "@/data/model/domain/Rule";
import { Icon } from "../../../components/common/Icon";
import { Pill } from "../../../components/common/Pill";
import { Switch } from "../../../components/common/Switch";

export function RuleCard({
  rule,
  pending,
  onToggle,
  onDelete,
}: {
  rule: Rule;
  pending: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <li className={`rule-card${rule.enabled ? "" : " off"}`} aria-busy={pending}>
      <div className="flow">
        <div className="flow-step">
          <span className="tag">When</span>
          <span className="txt">{rule.trigger}</span>
        </div>
        {rule.actions.map((action) => (
          <div className="flow-step" key={action}>
            <span className="tag">Then</span>
            <span className="txt">{action}</span>
          </div>
        ))}
      </div>
      <div className="rule-right">
        {rule.priority === "CRITICAL" && <Pill tone="danger">Critical</Pill>}
        <Pill tone={rule.kind === "PREDEFINED" ? "info" : "neutral"}>{rule.kind === "PREDEFINED" ? "Predefined" : "Custom"}</Pill>
        <Switch checked={rule.enabled} onChange={onToggle} disabled={pending} label={`Rule: ${rule.trigger}`} />
        {rule.kind === "CUSTOM" && (
          <button type="button" className="icon-only" onClick={onDelete} disabled={pending} aria-label={`Delete rule: ${rule.trigger}`}>
            <Icon name="trash" size={14} />
          </button>
        )}
      </div>
    </li>
  );
}
