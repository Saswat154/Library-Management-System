import { useEffect, useState } from 'react';
import { FiPlus, FiRotateCcw } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function IssuedBooks() {
  const [issues, setIssues] = useState([]);
  const [students, setStudents] = useState([]);
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ student_id: '', book_id: '' });
  const { addToast } = useToast();

  const fetchIssues = async () => {
    const res = await api.get(`/issues?search=${encodeURIComponent(search)}`);
    setIssues(res.data.issues);
  };

  useEffect(() => {
    api.get('/students').then((r) => setStudents(r.data.students));
    api.get('/books?availability=available&limit=100').then((r) => setBooks(r.data.books));
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [search]);

  const handleIssue = async (e) => {
    e.preventDefault();
    try {
      await api.post('/issues', form);
      addToast('Book issued successfully.', 'success');
      setModalOpen(false);
      fetchIssues();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to issue book.', 'error');
    }
  };

  const handleReturn = async (issueId) => {
    if (!window.confirm('Confirm book return?')) return;
    try {
      const res = await api.post('/returns', { issue_id: issueId });
      const msg = res.data.fine_amount > 0
        ? `Book returned! Overdue fine: ₹${res.data.fine_amount}`
        : 'Book returned on time!';
      addToast(msg, 'success');
      fetchIssues();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to return book.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Issued Books</h1>
          <p>Track active book issues, due dates, and process returns.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}><FiPlus /> Issue Book</button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <input
          className="form-control"
          placeholder="Search by issue ID, student, or book..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 340 }}
        />
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Issue ID</th>
              <th>Book</th>
              <th>Student</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((i) => (
              <tr key={i.id}>
                <td>#{i.id}</td>
                <td style={{ fontWeight: 600 }}>{i.book_title}</td>
                <td>{i.student_name} ({i.student_code})</td>
                <td>{String(i.issue_date).slice(0, 10)}</td>
                <td>{String(i.due_date).slice(0, 10)}</td>
                <td>
                  <span className={`badge badge-${i.status === 'Returned' ? 'success' : i.overdue_days > 0 ? 'danger' : 'info'}`}>
                    {i.status === 'Returned' ? 'Returned' : i.overdue_days > 0 ? `Overdue (${i.overdue_days}d)` : 'Issued'}
                  </span>
                </td>
                <td>
                  {i.status !== 'Returned' && (
                    <button className="btn btn-success btn-sm" onClick={() => handleReturn(i.id)}>
                      <FiRotateCcw /> Return
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Issue Book">
        <form onSubmit={handleIssue}>
          <div className="form-group">
            <label>Student *</label>
            <select className="form-control" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} required>
              <option value="">Select Student</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.student_code})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Book *</label>
            <select className="form-control" value={form.book_id} onChange={(e) => setForm({ ...form, book_id: e.target.value })} required>
              <option value="">Select Book</option>
              {books.map((b) => <option key={b.id} value={b.id}>{b.title} ({b.available_copies} avail)</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Confirm Issue</button>
        </form>
      </Modal>
    </div>
  );
}
