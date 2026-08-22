import React, { useState } from 'react';
import { X, FolderPlus, Sparkles } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import SearchableSelect from './SearchableSelect';

export default function QuickActionModal({ isOpen, onClose, onProjectCreated }) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Frontend');
  const [progress, setProgress] = useState('0');
  const [membersCount, setMembersCount] = useState('2');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Please enter a project name', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/dashboard/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          category,
          progress: parseInt(progress) || 0,
          membersCount: parseInt(membersCount) || 1,
          dueDate: dueDate || null
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast('Project created successfully!', 'success');
        setName('');
        setProgress('0');
        setDueDate('');
        if (onProjectCreated) onProjectCreated(data.project);
        onClose();
      } else {
        addToast(data.message || 'Failed to create project', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Error creating project', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: '480px',
        borderRadius: 'var(--radius-lg)',
        padding: '28px',
        position: 'relative',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
            }}>
              <FolderPlus size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>New Workspace Task</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Create a tracked initiative in SQLite database</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="btn-ghost"
            style={{ padding: '6px', borderRadius: 'var(--radius-sm)' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Project / Task Name</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Lomisco AI Engine Integration"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group">
              <label className="input-label">Category</label>
              <SearchableSelect
                value={category}
                onChange={setCategory}
                options={[
                  { value: 'Frontend', label: 'Frontend' },
                  { value: 'Backend', label: 'Backend' },
                  { value: 'Infrastructure', label: 'Infrastructure' },
                  { value: 'Security', label: 'Security' },
                  { value: 'Mobile', label: 'Mobile' }
                ]}
                placeholder="-- Type or Select Category --"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Initial Progress (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="input-field"
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group">
              <label className="input-label">Contributors Count</label>
              <input
                type="number"
                min="1"
                max="50"
                className="input-field"
                value={membersCount}
                onChange={(e) => setMembersCount(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Target Due Date</label>
              <input
                type="date"
                className="input-field"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Creating...' : 'Create Initiative'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
