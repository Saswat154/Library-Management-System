import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function BorrowingHistory() {
  const [issues, setIssues] = useState([]);

  useEffect(() => {
    api.get('/issues/my').then((r) => setIssues(r.data.issues));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Borrowing History</h1>
          <p>Complete history of all books you have borrowed.</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Return Date</th>
              <th>Fine</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {issues.length === 0 ? (
              <tr><td colSpan="6">No borrowing history found.</td></tr>
            ) : issues.map((i) => (
              <tr key={i.id}>
                <td style={{ fontWeight: 600 }}>{i.book_title}</td>
                <td>{String(i.issue_date).slice(0, 10)}</td>
                <td>{String(i.due_date).slice(0, 10)}</td>
                <td>{i.return_date ? String(i.return_date).slice(0, 10) : '-'}</td>
                <td>{i.fine_amount ? `₹${Number(i.fine_amount).toFixed(2)}` : '₹0.00'}</td>
                <td>
                  <span className={`badge ${i.status === 'Returned' ? 'badge-success' : 'badge-info'}`}>
                    {i.status}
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
