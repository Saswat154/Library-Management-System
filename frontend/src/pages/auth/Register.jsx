import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiBookOpen } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    department: '', course: '', academic_year: '', address: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      addToast('Registration successful! Welcome to LibraSphere.', 'success');
      navigate('/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 540 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div className="sidebar-logo">
            <FiBookOpen />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>Student Registration</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Create your digital library account</p>
          </div>
        </div>

        {error && (
          <div className="badge badge-danger" style={{ width: '100%', padding: '10px 12px', borderRadius: 8, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input name="name" className="form-control" value={form.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Email Address *</label>
              <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Password (min 6 chars) *</label>
              <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} required minLength={6} />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input name="phone" className="form-control" value={form.phone} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Department</label>
              <input name="department" className="form-control" placeholder="e.g. Computer Science" value={form.department} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Course</label>
              <input name="course" className="form-control" placeholder="e.g. B.Tech CSE" value={form.course} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Academic Year</label>
              <input name="academic_year" className="form-control" placeholder="e.g. 2nd Year" value={form.academic_year} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Address</label>
              <input name="address" className="form-control" value={form.address} onChange={handleChange} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
