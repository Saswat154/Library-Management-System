import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function MyBorrowedBooks() {
  const [issues, setIssues] = useState([]);

  useEffect(() => {
    api.get('/issues/my').then((r) => {
      setIssues(r.data.issues.filter((i) => i.status !== 'Returned'));
    });
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Borrowed Books</h1>
          <p>Currently issued books, due dates, and remaining days.</p>
        </div>
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Author</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {issues.length === 0 ? (
              <tr><td colSpan="5">You have no currently borrowed books.</td></tr>
            ) : issues.map((i) => (
              <tr key={i.id}>
                <td style={{ fontWeight: 600 }}>{i.book_title}</td>
                <td>{i.author_name}</td>
                <td>{String(i.issue_date).slice(0, 10)}</td>
                <td>{String(i.due_date).slice(0, 10)}</td>
                <td>
                  <span className={`badge ${i.remaining_days < 0 ? 'badge-danger' : 'badge-info'}`}>
                    {i.remaining_days < 0 ? `Overdue by ${Math.abs(i.remaining_days)} days` : `${i.remaining_days} days remaining`}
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
