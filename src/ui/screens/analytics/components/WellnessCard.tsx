import type { WellnessSummary } from "@/data/model/domain/Analytics";

export function WellnessCard({ wellness }: { wellness: WellnessSummary }) {
  const degrees = Math.round((wellness.activityScore / 100) * 360);
  return (
    <section className="card" aria-labelledby="wellness-title">
      <h2 id="wellness-title">Wellness monitoring</h2>
      <div className="muted">Activity of vulnerable occupants</div>
      <div className="wellness-ring">
        <div
          className="ring"
          role="img"
          aria-label={`Activity score ${wellness.activityScore} out of 100`}
          style={{ background: `conic-gradient(var(--success) 0deg ${degrees}deg, var(--cream-dim) ${degrees}deg 360deg)` }}
        >
          <div className="ring-inner">{wellness.activityScore}%</div>
        </div>
        <div className="muted" style={{ lineHeight: 1.45 }}>
          {wellness.detail}
        </div>
      </div>
    </section>
  );
}
