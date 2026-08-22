import React, { useState, useRef } from 'react';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  ArrowRight,
  Database
} from 'lucide-react';
import { parseUploadedFile, downloadTemplate, TABLE_TEMPLATES } from '../utils/fileImportExport';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function ImportModal({ isOpen, onClose, tableKey, onImportSuccess }) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const tableInfo = TABLE_TEMPLATES[tableKey] || { title: 'Master Table', headers: [] };

  const handleFileChange = async (selectedFile) => {
    if (!selectedFile) return;

    const fileExt = selectedFile.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(fileExt)) {
      addToast('Please upload a valid .xlsx, .xls, or .csv file.', 'error');
      return;
    }

    setFile(selectedFile);
    try {
      setParsing(true);
      const rows = await parseUploadedFile(selectedFile);
      setParsedRows(rows);
      addToast(`Parsed ${rows.length} rows from ${selectedFile.name}`, 'info');
    } catch (err) {
      addToast(err.message || 'Error parsing file', 'error');
      setFile(null);
      setParsedRows([]);
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleImportSubmit = async () => {
    if (parsedRows.length === 0) {
      addToast('No data to import.', 'error');
      return;
    }

    try {
      setImporting(true);
      const res = await fetch(`/api/masters/import/${tableKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rows: parsedRows })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(data.message || `Successfully imported records into ${tableInfo.title}!`, 'success');
        if (onImportSuccess) onImportSuccess();
        handleClose();
      } else {
        addToast(data.message || 'Import failed', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Network error during import', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setParsedRows([]);
    setParsing(false);
    setImporting(false);
    onClose();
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
        maxWidth: '720px',
        maxHeight: '90vh',
        borderRadius: 'var(--radius-lg)',
        padding: '28px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
            }}>
              <UploadCloud size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Import {tableInfo.title} Data</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Upload .xlsx, .xls, or .csv files into local SQLite database
              </p>
            </div>
          </div>

          <button onClick={handleClose} className="btn-ghost" style={{ padding: '6px' }}>
            <X size={20} />
          </button>
        </div>

        {/* Template download bar */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileSpreadsheet size={18} color="#60a5fa" />
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Need the correct column structure? Download standard template:
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => downloadTemplate(tableKey, 'xlsx')}
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
            >
              <Download size={13} /> Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => downloadTemplate(tableKey, 'csv')}
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
            >
              <Download size={13} /> CSV (.csv)
            </button>
          </div>
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragOver ? 'var(--accent-primary)' : 'var(--border-glass)'}`,
            borderRadius: 'var(--radius-md)',
            padding: '36px 20px',
            textAlign: 'center',
            background: isDragOver ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-input)',
            cursor: 'pointer',
            transition: 'all var(--transition-fast)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileChange(e.target.files[0]);
            }}
          />

          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            background: 'var(--bg-elevated)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-primary)',
          }}>
            <UploadCloud size={26} />
          </div>

          <div>
            <p style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
              {file ? file.name : 'Click to upload or drag & drop file here'}
            </p>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Supported formats: Microsoft Excel (.xlsx, .xls) and Comma-Separated Values (.csv)
            </p>
          </div>
        </div>

        {/* Preview Table */}
        {parsedRows.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Data Preview</span>
                <span className="badge badge-emerald">
                  <CheckCircle2 size={12} /> {parsedRows.length} Rows Ready
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Showing first {Math.min(5, parsedRows.length)} records
              </span>
            </div>

            <div style={{
              maxHeight: '180px',
              overflow: 'auto',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-input)'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-subtle)' }}>
                    {Object.keys(parsedRows[0]).slice(0, 7).map((col, idx) => (
                      <th key={idx} style={{ padding: '8px 12px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 5).map((row, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      {Object.keys(parsedRows[0]).slice(0, 7).map((col, cIdx) => (
                        <td key={cIdx} style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                          {String(row[col] || '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
          <button type="button" onClick={handleClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImportSubmit}
            disabled={parsedRows.length === 0 || importing || parsing}
            className="btn-primary"
          >
            {importing ? (
              <span className="pulse-glow">Importing to Database...</span>
            ) : (
              <>
                <Database size={16} />
                <span>Import {parsedRows.length > 0 ? `(${parsedRows.length} Rows)` : ''}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
