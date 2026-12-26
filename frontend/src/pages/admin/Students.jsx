import { useEffect, useState } from 'react';
import { FiPlus, FiUserCheck, FiUserX } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', department: '', course: '', academic_year: '' });
  const { addToast } = useToast();

  const fetchStudents = async () => {
    const res = await api.get(`/students?search=${encodeURIComponent(search)}`);
    setStudents(res.data.students);
  };

  useEffect(() => {
    fetchStudents();
  }, [search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/students', form);
      addToast('Student registered successfully.', 'success');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', phone: '', department: '', course: '', academic_year: '' });
      fetchStudents();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to register student.', 'error');
    }
  };

  const toggleStatus = async (student) => {
    const nextStatus = student.status === 'active' ? 'blocked' : 'active';
    try {
      await api.patch(`/students/${student.id}/status`, { status: nextStatus });
      addToast(`Student ${nextStatus === 'active' ? 'activated' : 'blocked'}.`, 'success');
      fetchStudents();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Student Management</h1>
          <p>View registered students, active issues, fines, and account status.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}><FiPlus /> Register Student</button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <input
          className="form-control"
          placeholder="Search by name, email, or student code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 340 }}
        />
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Active Issues</th>
              <th>Unpaid Fines</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td style={{ fontWeight: 600 }}>{s.student_code}</td>
                <td>{s.name}</td>
                <td>{s.email}</td>
                <td>{s.department || '-'}</td>
                <td>{s.active_issues}</td>
                <td>₹{Number(s.outstanding_fines).toFixed(2)}</td>
                <td>
                  <span className={`badge ${s.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                    {s.status}
                  </span>
                </td>
                <td>
                  <button
                    className={`btn btn-sm ${s.status === 'active' ? 'btn-danger' : 'btn-success'}`}
                    onClick={() => toggleStatus(s)}
                  >
                    {s.status === 'active' ? <><FiUserX /> Block</> : <><FiUserCheck /> Activate</>}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Register New Student">
        <form onSubmit={handleCreate}>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Password *</label>
              <input type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Department</label>
              <input className="form-control" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Course</label>
              <input className="form-control" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Register Student</button>
        </form>
      </Modal>
    </div>
  );
}
