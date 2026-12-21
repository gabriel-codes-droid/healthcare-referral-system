type Props = {
  status: Record<string, number>;
};

// Fixed order so a status keeps its place and colour whatever the counts are.
const STATUSES = ['pending', 'accepted', 'completed', 'rejected', 'cancelled'];

export default function ReferralStatusChart({ status }: Props) {
  const total = STATUSES.reduce((sum, key) => sum + (status[key] || 0), 0);
  const entries = STATUSES.map((key) => ({
    key,
    count: status[key] || 0,
    pct: total ? Math.round(((status[key] || 0) / total) * 100) : 0
  }));

  return (
    <section className="panel chart-panel">
      <div className="panel-header">
        <h2>Referral Status</h2>
      </div>
      {total === 0 ? (
        <p className="empty-text">Referral progress appears here once the first referral is created.</p>
      ) : (
        <div className="status-chart">
          <p className="status-total">
            <strong>{total}</strong> {total === 1 ? 'referral' : 'referrals'}
          </p>
          <div className="status-bar" aria-hidden="true">
            {entries
              .filter((entry) => entry.count > 0)
              .map((entry) => (
                <span
                  key={entry.key}
                  className={`fill-${entry.key}`}
                  style={{ flexGrow: entry.count }}
                  title={`${entry.key}: ${entry.count} (${entry.pct}%)`}
                />
              ))}
          </div>
          <ul className="legend">
            {entries.map((entry) => (
              <li key={entry.key}>
                <span className={`dot fill-${entry.key}`} />
                <span className="capitalize">{entry.key}</span>
                <strong>
                  {entry.count} ({entry.pct}%)
                </strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
