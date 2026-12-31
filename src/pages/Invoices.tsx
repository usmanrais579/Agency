import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Plus, Search, Eye, Trash2, Printer, CheckCircle, Edit2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { useAppContext } from '@/store/AppContext';
import { Invoice, InvoiceItem, InvoiceStatus } from '@/types';

export function Invoices() {
  const { invoices, clients, projects, services, agencySettings, addInvoice, updateInvoice, deleteInvoice } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Edit Invoice State
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [editFormData, setEditFormData] = useState<{
    issueDate: string;
    dueDate: string;
    status: InvoiceStatus;
    items: { description: string; quantity: number; unitPrice: number }[];
    taxRate: number;
    discount: number;
    notes: string;
  }>({
    issueDate: '',
    dueDate: '',
    status: 'Issued',
    items: [],
    taxRate: 5,
    discount: 0,
    notes: '',
  });

  // Invoice Form State
  const [formData, setFormData] = useState<{
    clientId: string;
    projectId: string;
    issueDate: string;
    dueDate: string;
    items: { description: string; quantity: number; unitPrice: number }[];
    taxRate: number;
    discount: number;
    notes: string;
  }>({
    clientId: '',
    projectId: '',
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 86400000 * 14).toISOString().split('T')[0],
    items: [{ description: 'SEO & Performance Audit', quantity: 1, unitPrice: 1200 }],
    taxRate: agencySettings.taxRate || 5.0,
    discount: 0,
    notes: 'Thank you for your business. Payment is due within 14 days.',
  });

  const subtotal = useMemo(() => {
    return formData.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  }, [formData.items]);

  const taxAmount = useMemo(() => {
    return (subtotal * formData.taxRate) / 100;
  }, [subtotal, formData.taxRate]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotal + taxAmount - formData.discount);
  }, [subtotal, taxAmount, formData.discount]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const client = clients.find(c => c.id === inv.clientId);
      const matchesSearch = 
        inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (client?.name.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
        (client?.businessName.toLowerCase().includes(searchTerm.toLowerCase()) || false);

      const matchesClient = clientFilter === 'All' || inv.clientId === clientFilter;
      const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;

      return matchesSearch && matchesClient && matchesStatus;
    });
  }, [invoices, clients, searchTerm, clientFilter, statusFilter]);

  const handleAddItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, unitPrice: 0 }],
    }));
  };

  const handleRemoveItem = (index: number) => {
    if (formData.items.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) => {
        if (i === index) {
          return { ...item, [field]: value };
        }
        return item;
      }),
    }));
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId) {
      alert('Please select a client.');
      return;
    }

    const items: InvoiceItem[] = formData.items.map((it, idx) => ({
      id: `item_${idx + 1}`,
      description: it.description || 'Service deliverable',
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      total: (Number(it.quantity) || 1) * (Number(it.unitPrice) || 0),
    }));

    const invoiceNumber = `${agencySettings.invoicePrefix || 'INV-'}${Math.floor(1000 + Math.random() * 9000)}`;

    await addInvoice({
      invoiceNumber,
      clientId: formData.clientId,
      projectId: formData.projectId || undefined,
      items,
      totalAmount: grandTotal,
      paidAmount: 0,
      remainingAmount: grandTotal,
      issueDate: formData.issueDate,
      dueDate: formData.dueDate,
      status: 'Issued',
    });

    setIsCreateModalOpen(false);
  };

  const handleStatusChange = async (invoiceId: string, newStatus: InvoiceStatus) => {
    await updateInvoice(invoiceId, { status: newStatus });
    if (previewInvoice && previewInvoice.id === invoiceId) {
      setPreviewInvoice(prev => prev ? { ...prev, status: newStatus } : null);
    }
  };

  const editSubtotal = useMemo(() => {
    return editFormData.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  }, [editFormData.items]);

  const editTaxAmount = useMemo(() => {
    return (editSubtotal * editFormData.taxRate) / 100;
  }, [editSubtotal, editFormData.taxRate]);

  const editGrandTotal = useMemo(() => {
    return Math.max(0, editSubtotal + editTaxAmount - editFormData.discount);
  }, [editSubtotal, editTaxAmount, editFormData.discount]);

  const handleStartEdit = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setEditFormData({
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      status: invoice.status,
      items: invoice.items && invoice.items.length > 0 
        ? invoice.items.map(i => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice }))
        : [{ description: 'Professional Services', quantity: 1, unitPrice: invoice.totalAmount }],
      taxRate: agencySettings.taxRate || 5,
      discount: 0,
      notes: 'Thank you for your business.',
    });
  };

  const handleEditInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInvoice) return;

    const items: InvoiceItem[] = editFormData.items.map(item => ({
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      description: item.description,
      quantity: Number(item.quantity) || 1,
      unitPrice: Number(item.unitPrice) || 0,
      total: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
    }));

    const total = editGrandTotal;
    const paid = editingInvoice.paidAmount || 0;
    const remaining = Math.max(0, total - paid);

    await updateInvoice(editingInvoice.id, {
      items,
      totalAmount: total,
      remainingAmount: remaining,
      issueDate: editFormData.issueDate,
      dueDate: editFormData.dueDate,
      status: editFormData.status,
    });

    setEditingInvoice(null);
  };

  const handleDeleteInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (window.confirm(`Are you sure you want to permanently delete invoice ${invoiceNumber}?`)) {
      await deleteInvoice(invoiceId);
      if (previewInvoice?.id === invoiceId) {
        setPreviewInvoice(null);
      }
      if (editingInvoice?.id === invoiceId) {
        setEditingInvoice(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Invoices" 
        description="Issue professional agency invoices and monitor settlement status."
        action={
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4 justify-between">
          <div className="w-full sm:w-96">
            <Input 
              placeholder="Search by invoice # or client..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="flex gap-3">
            <Select value={clientFilter} onChange={e => setClientFilter(e.target.value)} className="w-44">
              <option value="All">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40">
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Issued">Issued</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
              <option value="Cancelled">Cancelled</option>
            </Select>
          </div>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice #</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Issue Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[120px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInvoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  No invoices found matching criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredInvoices.map((invoice) => {
                const client = clients.find(c => c.id === invoice.clientId);
                return (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <span className="font-mono font-bold text-blue-600">{invoice.invoiceNumber}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-medium text-gray-900">{client?.name || 'Unknown'}</span>
                      <p className="text-xs text-gray-500">{client?.businessName}</p>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-600">
                        {new Date(invoice.issueDate).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-600">
                        {new Date(invoice.dueDate).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-bold text-gray-900">${invoice.totalAmount.toLocaleString()}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        invoice.status === 'Paid' ? 'success' : 
                        invoice.status === 'Partially Paid' ? 'info' : 
                        invoice.status === 'Overdue' ? 'danger' : 'default'
                      }>
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex justify-end items-center gap-1">
                        <button
                          onClick={() => setPreviewInvoice(invoice)}
                          title="View Invoice"
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleStartEdit(invoice)}
                          title="Edit Invoice"
                          className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteInvoice(invoice.id, invoice.invoiceNumber)}
                          title="Delete Invoice"
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Invoice Detail / Preview Modal */}
      {previewInvoice && (
        <Modal 
          isOpen={Boolean(previewInvoice)} 
          onClose={() => setPreviewInvoice(null)} 
          title={`Invoice ${previewInvoice.invoiceNumber}`}
        >
          <div className="space-y-6">
            {/* Header / Brand info */}
            <div className="flex justify-between items-start border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{agencySettings.agencyName}</h3>
                <p className="text-xs text-gray-500">{agencySettings.address}</p>
                <p className="text-xs text-gray-500">{agencySettings.email} • {agencySettings.phone}</p>
              </div>
              <div className="text-right">
                <span className="font-mono text-lg font-bold text-blue-600">{previewInvoice.invoiceNumber}</span>
                <p className="text-xs text-gray-500 mt-1">Issue: {new Date(previewInvoice.issueDate).toLocaleDateString()}</p>
                <p className="text-xs text-gray-500">Due: {new Date(previewInvoice.dueDate).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Bill To */}
            {(() => {
              const client = clients.find(c => c.id === previewInvoice.clientId);
              return (
                <div className="bg-gray-50 p-3 rounded-lg text-sm">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Billed To:</span>
                  <p className="font-semibold text-gray-900">{client?.name}</p>
                  <p className="text-xs text-gray-600">{client?.businessName}</p>
                  <p className="text-xs text-gray-600">{client?.email}</p>
                </div>
              );
            })()}

            {/* Items Table */}
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold text-gray-500">
                  <th className="py-2">Item / Service</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {previewInvoice.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2 font-medium text-gray-900">{it.description}</td>
                    <td className="py-2 text-right text-gray-600">{it.quantity}</td>
                    <td className="py-2 text-right text-gray-600">${it.unitPrice.toLocaleString()}</td>
                    <td className="py-2 text-right font-medium text-gray-900">${it.total.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals & Status */}
            <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500">Status:</span>
                <Select
                  value={previewInvoice.status}
                  onChange={e => handleStatusChange(previewInvoice.id, e.target.value as InvoiceStatus)}
                  className="h-8 text-xs w-36"
                >
                  <option value="Draft">Draft</option>
                  <option value="Issued">Issued</option>
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Paid">Paid</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Cancelled">Cancelled</option>
                </Select>
                {previewInvoice.status !== 'Paid' && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="text-xs text-emerald-700"
                    onClick={() => handleStatusChange(previewInvoice.id, 'Paid')}
                  >
                    <CheckCircle className="h-3 w-3 mr-1" /> Mark Paid
                  </Button>
                )}
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-500 block">Total Due:</span>
                <span className="text-2xl font-bold text-gray-900">${previewInvoice.totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-gray-100">
              <Button 
                variant="danger" 
                size="sm"
                onClick={() => handleDeleteInvoice(previewInvoice.id, previewInvoice.invoiceNumber)}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </Button>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    const inv = previewInvoice;
                    setPreviewInvoice(null);
                    handleStartEdit(inv);
                  }}
                >
                  <Edit2 className="h-4 w-4 mr-1" /> Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="h-4 w-4 mr-1" /> Print / PDF
                </Button>
                <Button size="sm" onClick={() => setPreviewInvoice(null)}>Close</Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Create Invoice Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Create New Agency Invoice">
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
              <Select 
                value={formData.clientId} 
                onChange={e => setFormData(prev => ({ ...prev, clientId: e.target.value }))}
                required
              >
                <option value="">-- Select Client --</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.businessName})</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Related Project</label>
              <Select 
                value={formData.projectId} 
                onChange={e => setFormData(prev => ({ ...prev, projectId: e.target.value }))}
              >
                <option value="">-- None / General Retainer --</option>
                {projects
                  .filter(p => !formData.clientId || p.clientId === formData.clientId)
                  .map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date *</label>
              <Input 
                type="date" 
                required 
                value={formData.issueDate}
                onChange={e => setFormData(prev => ({ ...prev, issueDate: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
              <Input 
                type="date" 
                required 
                value={formData.dueDate}
                onChange={e => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-sm font-medium text-gray-700">Invoice Items *</label>
              <Button type="button" size="sm" variant="outline" onClick={handleAddItem}>
                <Plus className="h-3 w-3 mr-1" /> Add Line
              </Button>
            </div>

            {formData.items.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <Input 
                  placeholder="Service description"
                  value={item.description}
                  onChange={e => handleItemChange(idx, 'description', e.target.value)}
                  className="flex-1"
                  required
                />
                <Input 
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={e => handleItemChange(idx, 'quantity', parseFloat(e.target.value) || 1)}
                  className="w-20"
                  required
                />
                <Input 
                  type="number"
                  min="0"
                  placeholder="Rate"
                  value={item.unitPrice}
                  onChange={e => handleItemChange(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                  className="w-28"
                  required
                />
                <span className="w-24 text-right text-xs font-semibold text-gray-700">
                  ${(item.quantity * item.unitPrice).toLocaleString()}
                </span>
                {formData.items.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => handleRemoveItem(idx)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Calculations Summary */}
          <div className="bg-gray-50 p-3 rounded-lg space-y-1.5 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal:</span>
              <span className="font-semibold">${subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax ({formData.taxRate}%):</span>
              <span className="font-semibold">+${taxAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-1 text-sm font-bold text-gray-900">
              <span>Total Invoice Amount:</span>
              <span className="text-blue-700">${grandTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Generate Invoice
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Invoice Modal */}
      {editingInvoice && (
        <Modal 
          isOpen={Boolean(editingInvoice)} 
          onClose={() => setEditingInvoice(null)} 
          title={`Edit Invoice ${editingInvoice.invoiceNumber}`}
        >
          <form onSubmit={handleEditInvoice} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                <Select
                  value={editFormData.status}
                  onChange={e => setEditFormData(prev => ({ ...prev, status: e.target.value as InvoiceStatus }))}
                  required
                >
                  <option value="Draft">Draft</option>
                  <option value="Issued">Issued</option>
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Paid">Paid</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Cancelled">Cancelled</option>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date *</label>
                <Input 
                  type="date"
                  required
                  value={editFormData.issueDate}
                  onChange={e => setEditFormData(prev => ({ ...prev, issueDate: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
                <Input 
                  type="date"
                  required
                  value={editFormData.dueDate}
                  onChange={e => setEditFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div>
            </div>

            {/* Line Items Section */}
            <div className="border-t border-gray-100 pt-3">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Invoice Items</span>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setEditFormData(prev => ({
                    ...prev,
                    items: [...prev.items, { description: '', quantity: 1, unitPrice: 0 }]
                  }))}
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Item
                </Button>
              </div>

              {editFormData.items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center mb-2">
                  <Input 
                    placeholder="Description" 
                    value={item.description}
                    onChange={e => {
                      const val = e.target.value;
                      setEditFormData(prev => {
                        const updated = [...prev.items];
                        updated[idx] = { ...updated[idx], description: val };
                        return { ...prev, items: updated };
                      });
                    }}
                    className="flex-1"
                    required
                  />
                  <Input 
                    type="number"
                    min="1"
                    placeholder="Qty" 
                    value={item.quantity}
                    onChange={e => {
                      const val = parseInt(e.target.value) || 1;
                      setEditFormData(prev => {
                        const updated = [...prev.items];
                        updated[idx] = { ...updated[idx], quantity: val };
                        return { ...prev, items: updated };
                      });
                    }}
                    className="w-20"
                  />
                  <Input 
                    type="number"
                    min="0"
                    placeholder="Unit Price" 
                    value={item.unitPrice}
                    onChange={e => {
                      const val = parseFloat(e.target.value) || 0;
                      setEditFormData(prev => {
                        const updated = [...prev.items];
                        updated[idx] = { ...updated[idx], unitPrice: val };
                        return { ...prev, items: updated };
                      });
                    }}
                    className="w-28"
                  />
                  {editFormData.items.length > 1 && (
                    <button 
                      type="button" 
                      onClick={() => setEditFormData(prev => ({
                        ...prev,
                        items: prev.items.filter((_, i) => i !== idx)
                      }))}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Calculations Summary */}
            <div className="bg-gray-50 p-3 rounded-lg space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal:</span>
                <span className="font-semibold">${editSubtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax ({editFormData.taxRate}%):</span>
                <span className="font-semibold">+${editTaxAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-1 text-sm font-bold text-gray-900">
                <span>Total Invoice Amount:</span>
                <span className="text-blue-700">${editGrandTotal.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Button type="button" variant="outline" onClick={() => setEditingInvoice(null)}>
                Cancel
              </Button>
              <Button type="submit">
                Update Invoice
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
