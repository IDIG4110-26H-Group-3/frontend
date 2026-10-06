export function EnergyTips({ tips }: { tips: string[] }) {
  return (
    <section className="card" aria-labelledby="energy-title">
      <h2 id="energy-title">Energy optimization</h2>
      <div className="muted">Suggestions based on occupancy and climate data</div>
      <ol className="tip-list">
        {tips.map((tip) => (
          <li className="tip-row" key={tip}>
            {tip}
          </li>
        ))}
      </ol>
    </section>
  );
}
