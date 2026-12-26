import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/notifications/logs').then((r) => setLogs(r.data.logs));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Activity Logs</h1>
          <p>Audit trail of system actions and user events.</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr><th>ID</th><th>User</th><th>Action</th><th>Description</th><th>Timestamp</th></tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>#{l.id}</td>
                <td>{l.user_name || 'System'}</td>
                <td><span className="badge badge-info">{l.action}</span></td>
                <td>{l.description}</td>
                <td>{new Date(l.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
