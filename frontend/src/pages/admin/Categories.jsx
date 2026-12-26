import { useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ category_name: '', description: '' });
  const { addToast } = useToast();

  const fetchCategories = async () => {
    const res = await api.get(`/categories?search=${encodeURIComponent(search)}`);
    setCategories(res.data.categories);
  };

  useEffect(() => {
    fetchCategories();
  }, [search]);

  const openModal = (cat = null) => {
    setEditing(cat);
    setForm(cat ? { category_name: cat.category_name, description: cat.description || '' } : { category_name: '', description: '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/categories/${editing.id}`, form);
        addToast('Category updated.', 'success');
      } else {
        await api.post('/categories', form);
        addToast('Category added.', 'success');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      addToast(err.response?.data?.message || 'Operation failed.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      addToast('Category deleted.', 'success');
      fetchCategories();
    } catch (err) {
      addToast(err.response?.data?.message || 'Cannot delete category.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Categories</h1>
          <p>Organize library books into subject categories.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}><FiPlus /> Add Category</button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <input
          className="form-control"
          placeholder="Search categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320 }}
        />
      </div>

      <div className="card table-wrapper">
        <table>
          <thead>
            <tr><th>ID</th><th>Category Name</th><th>Description</th><th>Books</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td>#{c.id}</td>
                <td style={{ fontWeight: 600 }}>{c.category_name}</td>
                <td>{c.description || '-'}</td>
                <td><span className="badge badge-info">{c.book_count}</span></td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openModal(c)}><FiEdit2 /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Category Name *</label>
            <input className="form-control" value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
        </form>
      </Modal>
    </div>
  );
}
