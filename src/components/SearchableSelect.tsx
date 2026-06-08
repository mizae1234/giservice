'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

interface SearchableSelectProps {
  options: string[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  label?: string;
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'เลือก...',
  disabled = false,
  required = false,
  label = '',
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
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

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative space-y-2" ref={containerRef}>
      {label && (
        <label className="text-xs font-bold text-gray-500 dark:text-slate-400">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm text-left outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white disabled:opacity-70 cursor-pointer"
        >
          <span className={value ? 'text-gray-900 dark:text-white' : 'text-gray-400'}>
            {value || placeholder}
          </span>
          <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && !disabled && (
          <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden animate-in fade-in duration-100 max-h-60 flex flex-col">
            <div className="relative p-2 border-b border-gray-100 dark:border-slate-750 flex items-center bg-gray-50/30 dark:bg-slate-850">
              <Search className="absolute left-4 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="ค้นหา..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-850 pl-8 pr-8 py-1.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                autoFocus
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-4 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="overflow-y-auto max-h-48 divide-y divide-gray-50 dark:divide-slate-750/50">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs hover:bg-brand-primary/5 dark:hover:bg-brand-primary/10 transition-colors ${
                      value === opt ? 'text-brand-primary font-bold bg-brand-primary/5' : 'text-gray-700 dark:text-slate-350'
                    }`}
                  >
                    {opt}
                  </button>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-gray-400">ไม่พบจังหวัดที่ค้นหา</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
