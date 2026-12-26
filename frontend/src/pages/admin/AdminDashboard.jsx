import { useEffect, useState } from 'react';
import { FiBook, FiUsers, FiClock, FiAlertCircle, FiDollarSign, FiCheckSquare } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/StatCard';

const COLORS = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/admin')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card">Loading dashboard...</div>;
  if (!data) return <div className="card">Failed to load dashboard data.</div>;

  const { stats, charts, recentActivities, recentRequests, overdueList, recentBooks } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Real-time overview of library inventory, circulation, and fines.</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard title="Total Books" value={stats.total_books} icon={<FiBook />} color="#3B82F6" />
        <StatCard title="Available Copies" value={`${stats.available_books} / ${stats.total_copies}`} icon={<FiCheckSquare />} color="#22C55E" />
        <StatCard title="Issued Books" value={stats.issued_books} icon={<FiClock />} color="#F59E0B" />
        <StatCard title="Total Students" value={stats.total_students} icon={<FiUsers />} color="#3B82F6" />
        <StatCard title="Pending Requests" value={stats.pending_requests} icon={<FiAlertCircle />} color="#F59E0B" />
        <StatCard title="Overdue Books" value={stats.overdue_books} icon={<FiAlertCircle />} color="#EF4444" />
        <StatCard title="Outstanding Fines" value={`₹${stats.outstanding_fines.toFixed(2)}`} icon={<FiDollarSign />} color="#EF4444" />
        <StatCard title="Collected Fines" value={`₹${stats.paid_fines.toFixed(2)}`} icon={<FiDollarSign />} color="#22C55E" />
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Monthly Book Issues</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={charts.monthlyIssues}>
              <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#172033', border: '1px solid #26334D' }} />
              <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Category Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={charts.categoryDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {charts.categoryDistribution.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#172033', border: '1px solid #26334D' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Recent Book Requests</h3>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Student</th><th>Book</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recentRequests.length === 0 ? (
                  <tr><td colSpan="3">No recent requests.</td></tr>
                ) : recentRequests.map((r) => (
                  <tr key={r.id}>
                    <td>{r.student_name}</td>
                    <td>{r.book_title}</td>
                    <td><span className={`badge badge-${r.status === 'Approved' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Overdue Books</h3>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Student</th><th>Book</th><th>Overdue</th></tr>
              </thead>
              <tbody>
                {overdueList.length === 0 ? (
                  <tr><td colSpan="3">No overdue books.</td></tr>
                ) : overdueList.map((o) => (
                  <tr key={o.id}>
                    <td>{o.student_name}</td>
                    <td>{o.book_title}</td>
                    <td><span className="badge badge-danger">{o.overdue_days} days</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Recently Added Books</h3>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Title</th><th>Author</th><th>Available</th></tr></thead>
              <tbody>
                {recentBooks.map((b) => (
                  <tr key={b.id}>
                    <td>{b.title}</td>
                    <td>{b.author_name}</td>
                    <td>{b.available_copies} / {b.total_copies}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 14 }}>Recent Activity Logs</h3>
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Action</th><th>Description</th></tr></thead>
              <tbody>
                {recentActivities.map((a) => (
                  <tr key={a.id}>
                    <td><span className="badge badge-info">{a.action}</span></td>
                    <td>{a.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
