import { useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function MyProfile() {
  const { user, setUser } = useAuth();
  const { addToast } = useToast();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.student?.phone || '',
    department: user?.student?.department || '',
    course: user?.student?.course || '',
    academic_year: user?.student?.academic_year || '',
    address: user?.student?.address || ''
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profile);
      const updated = { ...user, name: profile.name, student: { ...user.student, ...profile } };
      setUser(updated);
      localStorage.setItem('lms_user', JSON.stringify(updated));
      addToast('Profile updated successfully.', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', passwords);
      addToast('Password changed successfully.', 'success');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to change password.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Student Code: {user?.student?.student_code || '-'} | Email: {user?.email}</p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Personal Information</h3>
          <form onSubmit={handleProfileSave}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone</label>
                <input className="form-control" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Department</label>
                <input className="form-control" value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Course</label>
                <input className="form-control" value={profile.course} onChange={(e) => setProfile({ ...profile, course: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Academic Year</label>
                <input className="form-control" value={profile.academic_year} onChange={(e) => setProfile({ ...profile, academic_year: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <input className="form-control" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Update Profile</button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label>Current Password</label>
              <input type="password" className="form-control" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>New Password (min 6 chars)</label>
              <input type="password" className="form-control" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} required minLength={6} />
            </div>
            <button type="submit" className="btn btn-primary">Change Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
