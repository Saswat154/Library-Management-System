import { useEffect, useState } from 'react';
import { FiCheck } from 'react-icons/fi';
import api from '../../services/api';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = async () => {
    const res = await api.get('/notifications');
    setNotifications(res.data.notifications);
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    fetchNotifications();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated on requests, due dates, returns, and fines.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {notifications.length === 0 ? (
          <div className="card">No notifications yet.</div>
        ) : notifications.map((n) => (
          <div key={n.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: n.is_read ? 0.65 : 1 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <span className={`badge badge-${n.type}`}>{n.type}</span>
                <strong>{n.title}</strong>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{n.message}</p>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{new Date(n.created_at).toLocaleString()}</span>
            </div>
            {!n.is_read && (
              <button className="btn btn-secondary btn-sm" onClick={() => markRead(n.id)}>
                <FiCheck /> Mark Read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
