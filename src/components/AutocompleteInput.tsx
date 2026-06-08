'use client';

import React, { useState, useRef, useEffect } from 'react';

interface AutocompleteInputProps {
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  label?: string;
}

export default function AutocompleteInput({
  value,
  onChange,
  options,
  placeholder = '',
  disabled = false,
  required = false,
  label = '',
}: AutocompleteInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(
    (opt) =>
      opt.toLowerCase().includes(value.toLowerCase()) &&
      opt.toLowerCase() !== value.toLowerCase()
  );

  return (
    <div className="relative space-y-2" ref={containerRef}>
      {label && (
        <label className="text-xs font-bold text-gray-500 dark:text-slate-400">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          type="text"
          disabled={disabled}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white disabled:opacity-70"
          required={required}
        />

        {isOpen && value.trim() !== '' && filteredOptions.length > 0 && !disabled && (
          <div className="absolute left-0 right-0 z-50 mt-1 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden animate-in fade-in duration-100 max-h-48 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-750/50">
            {filteredOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setIsOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 text-xs hover:bg-brand-primary/5 dark:hover:bg-brand-primary/10 transition-colors text-gray-700 dark:text-slate-350"
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
