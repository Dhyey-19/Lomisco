import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, Check, Search } from 'lucide-react';

/**
 * Modern Searchable & Free-Type Combobox Component
 * Allows users to either type to filter and select or freely type custom text
 * Fully supports keyboard navigation (Arrow Up, Arrow Down, Enter, Escape, Tab)
 */
export default function SearchableSelect({
  value = '',
  onChange,
  options = [],
  placeholder = '-- Type or Select --',
  required = false,
  allowCustom = true,
  disabled = false,
  className = '',
  style = {},
  inputStyle = {}
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value || '');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const optionsListRef = useRef(null);

  // Sync internal searchTerm when external value changes
  useEffect(() => {
    setSearchTerm(value || '');
  }, [value]);

  // Normalize options to { value, label, sublabel, rightText }
  const normalizedOptions = (options || []).map(opt => {
    if (typeof opt === 'string' || typeof opt === 'number') {
      const str = String(opt);
      return { value: str, label: str, sublabel: '', rightText: '' };
    }
    if (!opt) return { value: '', label: '', sublabel: '', rightText: '' };
    const val = opt.value !== undefined && opt.value !== null ? String(opt.value) : (opt.label || opt.name || '');
    const lbl = opt.label !== undefined && opt.label !== null ? String(opt.label) : (opt.name || val || '');
    return {
      value: String(val),
      label: String(lbl),
      sublabel: String(opt.sublabel || opt.group_name || ''),
      rightText: String(opt.rightText || opt.country || '')
    };
  });

  // Filter options based on user typing
  const filteredOptions = normalizedOptions.filter(opt => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      (opt.label && opt.label.toLowerCase().includes(term)) ||
      (opt.value && opt.value.toLowerCase().includes(term)) ||
      (opt.sublabel && opt.sublabel.toLowerCase().includes(term)) ||
      (opt.rightText && opt.rightText.toLowerCase().includes(term))
    );
  });

  // Reset or initialize highlighted index when options or dropdown state changes
  useEffect(() => {
    if (isOpen) {
      const currentIndex = filteredOptions.findIndex(opt => opt.value === value);
      setHighlightedIndex(currentIndex >= 0 ? currentIndex : (filteredOptions.length > 0 ? 0 : -1));
    } else {
      setHighlightedIndex(-1);
    }
  }, [isOpen, searchTerm]);

  // Auto-scroll highlighted item into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && optionsListRef.current) {
      const activeEl = optionsListRef.current.children[highlightedIndex];
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        if (isOpen) {
          setIsOpen(false);
          // If user typed custom text and didn't select, notify parent with typed text only if changed
          if (allowCustom && searchTerm !== value) {
            onChange(searchTerm);
          }
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, searchTerm, value, onChange, allowCustom]);

  const handleInputChange = (e) => {
    const newVal = e.target.value;
    setSearchTerm(newVal);
    setIsOpen(true);
    onChange(newVal);
  };

  const handleSelectOption = (opt) => {
    if (!opt) return;
    setSearchTerm(opt.value);
    onChange(opt.value);
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSearchTerm('');
    onChange('');
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex(prev => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
      }
    } else if (e.key === 'Enter') {
      if (isOpen) {
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          handleSelectOption(filteredOptions[highlightedIndex]);
        } else if (filteredOptions.length > 0) {
          handleSelectOption(filteredOptions[0]);
        } else if (allowCustom && searchTerm.trim()) {
          onChange(searchTerm.trim());
          setIsOpen(false);
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === 'Tab') {
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        handleSelectOption(filteredOptions[highlightedIndex]);
      }
      setIsOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        ...style
      }}
      className={`searchable-select-container ${className}`}
    >
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required && !searchTerm}
          disabled={disabled}
          className="input-field"
          style={{
            paddingRight: '48px',
            textOverflow: 'ellipsis',
            background: '#ffffff',
            ...inputStyle
          }}
        />

        <div style={{
          position: 'absolute',
          right: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          color: 'var(--text-muted)'
        }}>
          {searchTerm && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost"
              style={{ padding: '2px', height: 'auto', color: '#94a3b8', cursor: 'pointer' }}
              title="Clear"
            >
              <X size={12} />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!disabled) {
                setIsOpen(!isOpen);
                inputRef.current?.focus();
              }
            }}
            className="btn-ghost"
            style={{ padding: '2px', height: 'auto', color: '#64748b', cursor: 'pointer' }}
            tabIndex={-1}
          >
            <ChevronDown size={14} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
          </button>
        </div>
      </div>

      {/* Floating Dropdown Menu */}
      {isOpen && !disabled && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 3000,
            background: '#ffffff',
            border: '1px solid #94a3b8',
            borderRadius: '0px',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.15)',
            maxHeight: '230px',
            overflowY: 'auto',
            animation: 'fadeIn 0.12s ease-in-out'
          }}
        >
          {filteredOptions.length === 0 ? (
            <div style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              {allowCustom ? (
                <span>Use custom: <strong>"{searchTerm}"</strong></span>
              ) : (
                <span>No matching options</span>
              )}
            </div>
          ) : (
            <div ref={optionsListRef} style={{ padding: '2px' }}>
              {filteredOptions.map((opt, index) => {
                const isSelected = opt.value === value;
                const isHighlighted = index === highlightedIndex;
                return (
                  <div
                    key={`${opt.value}-${index}`}
                    onClick={() => handleSelectOption(opt)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '0px',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isHighlighted ? '#e0f2fe' : (isSelected ? '#eff6ff' : 'transparent'),
                      color: isHighlighted ? '#0369a1' : (isSelected ? '#1d4ed8' : 'var(--text-primary)'),
                      fontWeight: (isSelected || isHighlighted) ? 700 : 400,
                      transition: 'background 0.08s ease'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1, minWidth: 0 }}>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {opt.label}
                      </span>
                      {opt.sublabel && !opt.rightText && (
                        <span style={{ fontSize: '0.7rem', color: isHighlighted ? '#0284c7' : (isSelected ? '#3b82f6' : 'var(--text-muted)') }}>
                          {opt.sublabel}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      {opt.rightText && (
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: isHighlighted ? '#0369a1' : (isSelected ? '#1d4ed8' : '#475569'),
                          background: isHighlighted ? '#bae6fd' : (isSelected ? '#dbeafe' : '#f1f5f9'),
                          border: isHighlighted ? '1px solid #7dd3fc' : (isSelected ? '1px solid #bfdbfe' : '1px solid #e2e8f0'),
                          padding: '1px 7px',
                          borderRadius: '0px',
                          whiteSpace: 'nowrap'
                        }}>
                          {opt.rightText}
                        </span>
                      )}
                      {isSelected && <Check size={14} color="#2563eb" style={{ flexShrink: 0 }} />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
