import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function ReturnedBooks() {
  const [returns, setReturns] = useState([]);

  useEffect(() => {
    api.get('/returns').then((r) => setReturns(r.data.returns));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Returned Books</h1>
          <p>History of all returned books and overdue fine assessments.</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Return ID</th>
              <th>Book</th>
              <th>Student</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Return Date</th>
              <th>Condition</th>
              <th>Fine</th>
            </tr>
          </thead>
          <tbody>
            {returns.length === 0 ? (
              <tr><td colSpan="8">No returned books yet.</td></tr>
            ) : returns.map((r) => (
              <tr key={r.id}>
                <td>#{r.id}</td>
                <td style={{ fontWeight: 600 }}>{r.book_title}</td>
                <td>{r.student_name} ({r.student_code})</td>
                <td>{String(r.issue_date).slice(0, 10)}</td>
                <td>{String(r.due_date).slice(0, 10)}</td>
                <td>{String(r.return_date).slice(0, 10)}</td>
                <td><span className="badge badge-info">{r.condition}</span></td>
                <td>{r.fine_amount ? `₹${Number(r.fine_amount).toFixed(2)} (${r.payment_status})` : '₹0.00'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
