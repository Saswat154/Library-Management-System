import { useEffect, useState } from 'react';
import { FiBook, FiClock, FiCheckCircle, FiAlertCircle, FiDollarSign } from 'react-icons/fi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/student')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card">Loading dashboard...</div>;
  if (!data) return <div className="card">Failed to load dashboard.</div>;

  const { stats, upcomingDue, recentBooks, notifications } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p>Student ID: {user?.student?.student_code || '-'}</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard title="Currently Borrowed" value={stats.currently_borrowed} icon={<FiBook />} color="#3B82F6" />
        <StatCard title="Pending Requests" value={stats.pending_requests} icon={<FiClock />} color="#F59E0B" />
        <StatCard title="Approved Requests" value={stats.approved_requests} icon={<FiCheckCircle />} color="#22C55E" />
        <StatCard title="Overdue Books" value={stats.overdue_books} icon={<FiAlertCircle />} color="#EF4444" />
        <StatCard title="Outstanding Fines" value={`₹${stats.outstanding_fines.toFixed(2)}`} icon={<FiDollarSign />} color="#EF4444" />
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Upcoming Due Dates</h3>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Book</th><th>Due Date</th><th>Remaining</th></tr></thead>
              <tbody>
                {upcomingDue.length === 0 ? (
                  <tr><td colSpan="3">No active borrowed books.</td></tr>
                ) : upcomingDue.map((u) => (
                  <tr key={u.id}>
                    <td>{u.book_title}</td>
                    <td>{String(u.due_date).slice(0, 10)}</td>
                    <td>
                      <span className={`badge ${u.remaining_days < 0 ? 'badge-danger' : 'badge-info'}`}>
                        {u.remaining_days < 0 ? `${Math.abs(u.remaining_days)}d overdue` : `${u.remaining_days}d left`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Recent Notifications</h3>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No recent notifications.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifications.map((n) => (
                <div key={n.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-color)' }}>
                  <strong style={{ fontSize: 14 }}>{n.title}</strong>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 14 }}>Recently Added Books</h3>
        <div className="books-grid">
          {recentBooks.map((b) => (
            <div key={b.id} className="card" style={{ background: 'var(--bg-main)' }}>
              <h4 style={{ marginBottom: 4 }}>{b.title}</h4>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>{b.author_name}</p>
              <span className={`badge ${b.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                {b.available_copies > 0 ? `${b.available_copies} Available` : 'Unavailable'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
