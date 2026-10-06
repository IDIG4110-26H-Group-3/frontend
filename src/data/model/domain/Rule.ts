export type RuleKind = "PREDEFINED" | "CUSTOM";
export type RulePriority = "CRITICAL" | "NORMAL";

/** One automation rule: "when <trigger> then <actions>". */
export interface Rule {
  id: string;
  trigger: string;
  actions: string[];
  enabled: boolean;
  kind: RuleKind;
  priority: RulePriority;
}

/** Input when the user creates a rule from the UI. */
export interface NewRule {
  trigger: string;
  actions: string[];
  priority: RulePriority;
}

/** Suggestions offered in the "Create rule" dialog. */
export const TRIGGER_OPTIONS = [
  "Smoke detected",
  "Gas detected",
  "Water leak detected",
  "Security event confirmed",
  "Front door opened while Away",
  "No motion in hallway for 8 hrs",
  "Temperature below 16 °C",
];

export const ACTION_OPTIONS = [
  "Unlock all exits",
  "Lock all doors",
  "Notify fire department",
  "Shut off water",
  "Turn on all lights",
  "Start camera recording",
  "Send push alert to owner",
  "Notify wellness contact",
  "Raise heating",
];
