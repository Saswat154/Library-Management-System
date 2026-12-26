export default function StatCard({ title, value, icon, color = '#3B82F6' }) {
  return (
    <div className="card stat-card">
      <div className="stat-card-info">
        <span>{title}</span>
        <h3>{value}</h3>
      </div>
      <div className="stat-icon" style={{ backgroundColor: `${color}22`, color }}>
        {icon}
      </div>
    </div>
  );
}
