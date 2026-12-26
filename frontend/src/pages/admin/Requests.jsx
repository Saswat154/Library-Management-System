import { useEffect, useState } from 'react';
import { FiCheck, FiX, FiBookOpen } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function Requests() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const { addToast } = useToast();

  const fetchRequests = async () => {
    const res = await api.get(`/requests?status=${statusFilter}`);
    setRequests(res.data.requests);
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const handleApprove = async (id) => {
    try {
      await api.patch(`/requests/${id}/approve`);
      addToast('Request approved.', 'success');
      fetchRequests();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to approve.', 'error');
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Enter rejection reason (optional):') || 'Rejected by admin';
    try {
      await api.patch(`/requests/${id}/reject`, { admin_remarks: reason });
      addToast('Request rejected.', 'info');
      fetchRequests();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to reject.', 'error');
    }
  };

  const handleIssueFromRequest = async (req) => {
    try {
      await api.post('/issues', {
        student_id: req.student_id,
        book_id: req.book_id,
        request_id: req.id
      });
      addToast('Book issued successfully!', 'success');
      fetchRequests();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to issue book.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Book Requests</h1>
          <p>Review, approve, reject, or issue student book requests.</p>
        </div>
        <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Issued">Issued</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Student</th>
              <th>Book</th>
              <th>Available</th>
              <th>Request Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr><td colSpan="7">No requests found.</td></tr>
            ) : requests.map((r) => (
              <tr key={r.id}>
                <td>#{r.id}</td>
                <td>{r.student_name} ({r.student_code})</td>
                <td style={{ fontWeight: 600 }}>{r.book_title}</td>
                <td>{r.available_copies}</td>
                <td>{new Date(r.request_date).toLocaleDateString()}</td>
                <td>
                  <span className={`badge badge-${r.status === 'Approved' || r.status === 'Issued' ? 'success' : r.status === 'Rejected' ? 'danger' : 'warning'}`}>
                    {r.status}
                  </span>
                </td>
                <td style={{ display: 'flex', gap: 8 }}>
                  {r.status === 'Pending' && (
                    <>
                      <button className="btn btn-success btn-sm" onClick={() => handleApprove(r.id)}><FiCheck /> Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleReject(r.id)}><FiX /> Reject</button>
                    </>
                  )}
                  {r.status === 'Approved' && (
                    <button className="btn btn-primary btn-sm" onClick={() => handleIssueFromRequest(r)}><FiBookOpen /> Issue Book</button>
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
