import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  X, 
  Users, 
  Briefcase, 
  Layers, 
  CheckSquare, 
  CreditCard, 
  FileText, 
  Folder,
  ArrowRight,
  Command
} from 'lucide-react';
import { useAppContext } from '@/store/AppContext';
import { cn } from '@/lib/utils';

interface SearchResultItem {
  id: string;
  type: 'Client' | 'Project' | 'Service' | 'Task' | 'Payment' | 'Invoice' | 'File';
  title: string;
  subtitle: string;
  url: string;
  badge?: string;
}

export function GlobalSearch() {
  const navigate = useNavigate();
  const { 
    clients, 
    projects, 
    services, 
    tasks, 
    payments, 
    invoices, 
    files 
  } = useAppContext();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut listener (Cmd+K or Ctrl+K or /)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Search through all actual stored data entities
  const results = useMemo<SearchResultItem[]>(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];

    const items: SearchResultItem[] = [];

    // 1. Clients
    clients.forEach(c => {
      const match = 
        c.name.toLowerCase().includes(trimmed) ||
        (c.businessName && c.businessName.toLowerCase().includes(trimmed)) ||
        (c.email && c.email.toLowerCase().includes(trimmed)) ||
        (c.phone && c.phone.includes(trimmed)) ||
        (c.notes && c.notes.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `client_${c.id}`,
          type: 'Client',
          title: c.name,
          subtitle: c.businessName ? `${c.businessName} • ${c.email || c.phone || 'Client'}` : (c.email || c.phone || 'Client'),
          url: `/clients/${c.id}`,
          badge: c.status
        });
      }
    });

    // 2. Projects
    projects.forEach(p => {
      const client = clients.find(c => c.id === p.clientId);
      const match = 
        p.name.toLowerCase().includes(trimmed) ||
        (p.description && p.description.toLowerCase().includes(trimmed)) ||
        (p.notes && p.notes.toLowerCase().includes(trimmed)) ||
        (client && client.name.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `project_${p.id}`,
          type: 'Project',
          title: p.name,
          subtitle: `${client ? client.name + ' • ' : ''}$${p.totalAmount.toLocaleString()} • ${p.status}`,
          url: `/projects/${p.id}`,
          badge: p.status
        });
      }
    });

    // 3. Services
    services.forEach(s => {
      const match = 
        s.name.toLowerCase().includes(trimmed) ||
        (s.category && s.category.toLowerCase().includes(trimmed)) ||
        (s.description && s.description.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `service_${s.id}`,
          type: 'Service',
          title: s.name,
          subtitle: `${s.category || 'General'} • $${(s.basePrice ?? s.price ?? 0).toLocaleString()} • ${s.billingType || 'One-time'}`,
          url: `/services`,
          badge: s.category || 'Service'
        });
      }
    });

    // 4. Tasks
    tasks.forEach(t => {
      const project = projects.find(p => p.id === t.projectId);
      const match = 
        t.title.toLowerCase().includes(trimmed) ||
        (t.description && t.description.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `task_${t.id}`,
          type: 'Task',
          title: t.title,
          subtitle: `${project ? project.name + ' • ' : ''}Priority: ${t.priority} • Due: ${t.dueDate || 'N/A'}`,
          url: `/tasks`,
          badge: t.status
        });
      }
    });

    // 5. Payments
    payments.forEach(pay => {
      const client = clients.find(c => c.id === pay.clientId);
      const project = projects.find(p => p.id === pay.projectId);
      const match = 
        (pay.referenceNumber && pay.referenceNumber.toLowerCase().includes(trimmed)) ||
        (pay.notes && pay.notes.toLowerCase().includes(trimmed)) ||
        (pay.paymentMethod && pay.paymentMethod.toLowerCase().includes(trimmed)) ||
        pay.amount.toString().includes(trimmed) ||
        (client && client.name.toLowerCase().includes(trimmed)) ||
        (project && project.name.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `payment_${pay.id}`,
          type: 'Payment',
          title: `+$${pay.amount.toLocaleString()} via ${pay.paymentMethod}`,
          subtitle: `${client?.name || 'Client'} • Ref: ${pay.referenceNumber || 'N/A'} • ${new Date(pay.paymentDate).toLocaleDateString()}`,
          url: `/payments`,
          badge: pay.paymentMethod
        });
      }
    });

    // 6. Invoices
    invoices.forEach(inv => {
      const client = clients.find(c => c.id === inv.clientId);
      const match = 
        inv.invoiceNumber.toLowerCase().includes(trimmed) ||
        inv.status.toLowerCase().includes(trimmed) ||
        inv.totalAmount.toString().includes(trimmed) ||
        (client && client.name.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `invoice_${inv.id}`,
          type: 'Invoice',
          title: inv.invoiceNumber,
          subtitle: `${client?.name || 'Client'} • $${inv.totalAmount.toLocaleString()} • Due: ${new Date(inv.dueDate).toLocaleDateString()}`,
          url: `/invoices`,
          badge: inv.status
        });
      }
    });

    // 7. Files
    files.forEach(f => {
      const client = clients.find(c => c.id === f.clientId);
      const match = 
        f.name.toLowerCase().includes(trimmed) ||
        (f.storagePath && f.storagePath.toLowerCase().includes(trimmed));

      if (match) {
        items.push({
          id: `file_${f.id}`,
          type: 'File',
          title: f.name,
          subtitle: `${client?.name || 'Client'} • ${(f.size / 1024).toFixed(1)} KB`,
          url: `/files`,
          badge: f.type.split('/')[1] || 'File'
        });
      }
    });

    return items;
  }, [query, clients, projects, services, tasks, payments, invoices, files]);

  const handleSelectResult = (item: SearchResultItem) => {
    setIsOpen(false);
    navigate(item.url);
  };

  const handleKeyDownInInput = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelectResult(results[selectedIndex]);
      }
    }
  };

  const getEntityIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'Client': return <Users className="h-4 w-4 text-blue-600" />;
      case 'Project': return <Briefcase className="h-4 w-4 text-indigo-600" />;
      case 'Service': return <Layers className="h-4 w-4 text-emerald-600" />;
      case 'Task': return <CheckSquare className="h-4 w-4 text-amber-600" />;
      case 'Payment': return <CreditCard className="h-4 w-4 text-green-600" />;
      case 'Invoice': return <FileText className="h-4 w-4 text-purple-600" />;
      case 'File': return <Folder className="h-4 w-4 text-rose-600" />;
    }
  };

  return (
    <>
      {/* Search Trigger Button in Header */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-500 bg-gray-100 hover:bg-gray-200/80 hover:text-gray-900 rounded-lg border border-gray-200 transition-colors w-44 sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Global search across clients, projects, tasks, and financials"
      >
        <Search className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
        <span className="truncate text-left flex-1">Search records...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-gray-500 bg-white border border-gray-200 rounded">
          <Command className="h-2.5 w-2.5" /> K
        </kbd>
      </button>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4">
          <div 
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div 
            ref={dropdownRef}
            className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-2xl max-h-[80vh] flex flex-col relative z-10 overflow-hidden"
          >
            {/* Search Input Bar */}
            <div className="flex items-center px-4 py-3 border-b border-gray-100 gap-3">
              <Search className="h-5 w-5 text-gray-400 flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDownInInput}
                placeholder="Search clients, projects, services, tasks, payments, invoices, files..."
                className="w-full text-sm text-gray-900 placeholder:text-gray-400 bg-transparent border-none focus:outline-none"
              />
              {query && (
                <button 
                  onClick={() => setQuery('')}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-md"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button 
                onClick={() => setIsOpen(false)}
                className="text-xs font-medium text-gray-400 hover:text-gray-600 px-1.5 py-0.5 border border-gray-200 rounded"
              >
                ESC
              </button>
            </div>

            {/* Search Results / Content Area */}
            <div className="flex-1 overflow-y-auto p-2">
              {query.trim() === '' ? (
                <div className="p-8 text-center text-gray-400">
                  <Search className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm font-medium text-gray-700">Search across all agency records</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Type a client name, project title, invoice number, payment reference, or task
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-[11px] text-gray-500">
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Clients ({clients.length})</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Projects ({projects.length})</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Services ({services.length})</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Tasks ({tasks.length})</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Payments ({payments.length})</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Invoices ({invoices.length})</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">Files ({files.length})</span>
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-gray-700">No records found matching "{query}"</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Try searching by another keyword, client name, invoice number, or status.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex justify-between">
                    <span>Results ({results.length})</span>
                    <span>Use ↑ and ↓ to navigate, Enter to select</span>
                  </div>
                  {results.map((item, idx) => (
                    <div
                      key={item.id}
                      onClick={() => handleSelectResult(item)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-colors text-left",
                        selectedIndex === idx ? "bg-blue-50/80 text-blue-900" : "hover:bg-gray-50 text-gray-900"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-md bg-white border border-gray-200/80 shadow-xs flex-shrink-0">
                          {getEntityIcon(item.type)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">{item.title}</span>
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 flex-shrink-0">
                              {item.type}
                            </span>
                            {item.badge && (
                              <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-blue-100/70 text-blue-700 flex-shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 truncate mt-0.5">{item.subtitle}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 flex-shrink-0 ml-2" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
              <span>Local-first search • Instant client-side index</span>
              <span>AgencyPro CRM</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
