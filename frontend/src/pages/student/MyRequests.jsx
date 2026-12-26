import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function MyRequests() {
  const [requests, setRequests] = useState([]);
  const { addToast } = useToast();

  const fetchRequests = async () => {
    const res = await api.get('/requests/my');
    setRequests(res.data.requests);
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this book request?')) return;
    try {
      await api.patch(`/requests/${id}/cancel`);
      addToast('Request cancelled.', 'info');
      fetchRequests();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to cancel.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Book Requests</h1>
          <p>Track the status of your book borrowing requests.</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Author</th>
              <th>Request Date</th>
              <th>Status</th>
              <th>Remarks</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr><td colSpan="6">You have not submitted any book requests yet.</td></tr>
            ) : requests.map((r) => (
              <tr key={r.id}>
                <td style={{ fontWeight: 600 }}>{r.book_title}</td>
                <td>{r.author_name}</td>
                <td>{new Date(r.request_date).toLocaleDateString()}</td>
                <td>
                  <span className={`badge badge-${r.status === 'Approved' || r.status === 'Issued' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}`}>
                    {r.status}
                  </span>
                </td>
                <td>{r.admin_remarks || '-'}</td>
                <td>
                  {r.status === 'Pending' && (
                    <button className="btn btn-danger btn-sm" onClick={() => handleCancel(r.id)}>Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
