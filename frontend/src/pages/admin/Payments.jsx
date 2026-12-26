import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Payments() {
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    api.get('/payments').then((r) => setPayments(r.data.payments));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Payments</h1>
          <p>History of all recorded fine payments.</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Payment ID</th>
              <th>Student</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Reference</th>
              <th>Paid At</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr><td colSpan="6">No payments recorded yet.</td></tr>
            ) : payments.map((p) => (
              <tr key={p.id}>
                <td>#{p.id}</td>
                <td>{p.student_name} ({p.student_code})</td>
                <td style={{ fontWeight: 600 }}>₹{Number(p.amount).toFixed(2)}</td>
                <td><span className="badge badge-info">{p.payment_method}</span></td>
                <td>{p.payment_reference || '-'}</td>
                <td>{new Date(p.paid_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
