import type { ActivityEntry } from "@/data/model/domain/House";
import { formatRelative } from "@/util/format";

export function ActivityFeed({ entries }: { entries: ActivityEntry[] }) {
  return (
    <section className="card" aria-labelledby="activity-title">
      <h2 id="activity-title">Recent activity</h2>
      <div className="muted">Correlated events across sensors</div>
      {entries.length === 0 ? (
        <p className="muted">Nothing has happened yet today.</p>
      ) : (
        <ul className="feed" aria-live="polite">
          {entries.map((entry) => (
            <li className="feed-item" key={entry.id}>
              <span className={`feed-dot ${entry.tone}`} />
              <div>
                <div className="feed-text">{entry.text}</div>
                <div className="feed-time">{formatRelative(entry.timestamp)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
