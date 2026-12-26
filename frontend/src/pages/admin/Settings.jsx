import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function Settings() {
  const [settings, setSettings] = useState([]);
  const { addToast } = useToast();

  useEffect(() => {
    api.get('/notifications/settings').then((r) => setSettings(r.data.settings));
  }, []);

  const handleChange = (key, value) => {
    setSettings((prev) => prev.map((s) => (s.setting_key === key ? { ...s, setting_value: value } : s)));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/notifications/settings', { settings });
      addToast('Library settings updated.', 'success');
    } catch {
      addToast('Failed to update settings.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Library Settings</h1>
          <p>Configure borrowing duration, overdue fine rate (INR), and borrowing limits.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        <form onSubmit={handleSave}>
          {settings.map((s) => (
            <div className="form-group" key={s.setting_key}>
              <label>{s.description || s.setting_key}</label>
              <input
                type="number"
                className="form-control"
                value={s.setting_value}
                onChange={(e) => handleChange(s.setting_key, e.target.value)}
                required
              />
            </div>
          ))}
          <button type="submit" className="btn btn-primary">Save Settings</button>
        </form>
      </div>
    </div>
  );
}
