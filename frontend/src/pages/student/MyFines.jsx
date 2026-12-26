import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function MyFines() {
  const [fines, setFines] = useState([]);

  useEffect(() => {
    api.get('/fines/my').then((r) => setFines(r.data.fines));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Fines</h1>
          <p>View overdue fines and payment status (in INR).</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Due Date</th>
              <th>Return Date</th>
              <th>Overdue Days</th>
              <th>Fine Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {fines.length === 0 ? (
              <tr><td colSpan="6">You have no fines.</td></tr>
            ) : fines.map((f) => (
              <tr key={f.id}>
                <td style={{ fontWeight: 600 }}>{f.book_title}</td>
                <td>{String(f.due_date).slice(0, 10)}</td>
                <td>{f.return_date ? String(f.return_date).slice(0, 10) : '-'}</td>
                <td>{f.overdue_days} days</td>
                <td style={{ fontWeight: 600 }}>₹{Number(f.fine_amount).toFixed(2)}</td>
                <td>
                  <span className={`badge ${f.payment_status === 'Paid' ? 'badge-success' : 'badge-danger'}`}>
                    {f.payment_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
