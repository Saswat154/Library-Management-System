import { useEffect, useState } from 'react';
import { FiDollarSign } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function Fines() {
  const [fines, setFines] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedFine, setSelectedFine] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentRef, setPaymentRef] = useState('');
  const { addToast } = useToast();

  const fetchFines = async () => {
    const res = await api.get(`/fines?status=${statusFilter}`);
    setFines(res.data.fines);
  };

  useEffect(() => {
    fetchFines();
  }, [statusFilter]);

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payments', {
        fine_id: selectedFine.id,
        payment_method: paymentMethod,
        payment_reference: paymentRef
      });
      addToast('Fine payment recorded successfully.', 'success');
      setSelectedFine(null);
      setPaymentRef('');
      fetchFines();
    } catch (err) {
      addToast(err.response?.data?.message || 'Payment failed.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Fine Management</h1>
          <p>Track overdue fines in INR (₹) and record payments.</p>
        </div>
        <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">All Fines</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Fine ID</th>
              <th>Student</th>
              <th>Book</th>
              <th>Overdue Days</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {fines.length === 0 ? (
              <tr><td colSpan="7">No fines found.</td></tr>
            ) : fines.map((f) => (
              <tr key={f.id}>
                <td>#{f.id}</td>
                <td>{f.student_name} ({f.student_code})</td>
                <td>{f.book_title}</td>
                <td>{f.overdue_days} days</td>
                <td style={{ fontWeight: 600 }}>₹{Number(f.fine_amount).toFixed(2)}</td>
                <td>
                  <span className={`badge ${f.payment_status === 'Paid' ? 'badge-success' : 'badge-danger'}`}>
                    {f.payment_status}
                  </span>
                </td>
                <td>
                  {f.payment_status === 'Unpaid' && (
                    <button className="btn btn-primary btn-sm" onClick={() => setSelectedFine(f)}>
                      <FiDollarSign /> Record Payment
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={!!selectedFine} onClose={() => setSelectedFine(null)} title="Record Fine Payment">
        {selectedFine && (
          <form onSubmit={handlePayment}>
            <p style={{ marginBottom: 16 }}>
              Student: <strong>{selectedFine.student_name}</strong><br />
              Amount Due: <strong>₹{Number(selectedFine.fine_amount).toFixed(2)}</strong>
            </p>
            <div className="form-group">
              <label>Payment Method</label>
              <select className="form-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="NetBanking">NetBanking</option>
              </select>
            </div>
            <div className="form-group">
              <label>Reference / Receipt No (optional)</label>
              <input className="form-control" value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-success">Confirm Payment</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
