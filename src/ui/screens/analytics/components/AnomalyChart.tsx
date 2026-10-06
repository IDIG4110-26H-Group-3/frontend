import type { AnomalyDay } from "@/data/model/domain/Analytics";

export function AnomalyChart({ days, note }: { days: AnomalyDay[]; note: string }) {
  const max = Math.max(1, ...days.map((d) => d.eventCount));
  return (
    <section className="card" aria-labelledby="anomaly-title">
      <h2 id="anomaly-title">Anomaly detection</h2>
      <div className="muted">Events per day compared with the normal pattern</div>
      <ul className="bars">
        {days.map((day) => (
          <li key={day.label}>
            <div
              className={`bar${day.flagged ? " flag" : ""}`}
              style={{ height: `${(day.eventCount / max) * 100}%` }}
              aria-label={`${day.label}: ${day.eventCount} events${day.flagged ? ", flagged as unusual" : ""}`}
            >
              <span className="bar-label" aria-hidden="true">
                {day.label}
              </span>
            </div>
          </li>
        ))}
      </ul>
      {note && <div className="muted">{note}</div>}
    </section>
  );
}
