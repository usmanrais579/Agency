import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Card, CardContent } from '@/components/ui/Card';
import { Plus, Search, DollarSign, TrendingUp, AlertCircle, CheckCircle, Clock, Eye, Edit2, Trash2, Calendar, CreditCard, Hash, FileText, User } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { useAppContext } from '@/store/AppContext';
import { Payment, PaymentMethod } from '@/types';
import { calculateProjectFinancials, calculateAgencyFinancialMetrics } from '@/lib/financials';

export function Payments() {
  const { payments, projects, clients, addPayment, updatePayment, deletePayment } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // View Details Modal State
  const [selectedPaymentForView, setSelectedPaymentForView] = useState<Payment | null>(null);

  // Edit Payment Modal State
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [editFormData, setEditFormData] = useState<{
    amount: string;
    paymentDate: string;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    notes: string;
  }>({
    amount: '',
    paymentDate: '',
    paymentMethod: 'Bank Transfer',
    referenceNumber: '',
    notes: '',
  });
  const [editErrorMessage, setEditErrorMessage] = useState<string | null>(null);

  // New Payment Form State
  const [formData, setFormData] = useState<{
    clientId: string;
    projectId: string;
    amount: string;
    paymentDate: string;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    notes: string;
  }>({
    clientId: '',
    projectId: '',
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Bank Transfer',
    referenceNumber: '',
    notes: '',
  });

  // Selected project for financial preview in the modal
  const selectedProject = useMemo(() => {
    return projects.find(p => p.id === formData.projectId);
  }, [projects, formData.projectId]);

  const selectedProjectFinancials = useMemo(() => {
    if (!selectedProject) return null;
    return calculateProjectFinancials(selectedProject, payments);
  }, [selectedProject, payments]);

  // Overall Financial Metrics
  const agencyMetrics = useMemo(() => {
    return calculateAgencyFinancialMetrics(projects, payments);
  }, [projects, payments]);

  // Filtered Payments List
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const client = clients.find(c => c.id === p.clientId);
      const project = projects.find(pr => pr.id === p.projectId);

      const matchesSearch = 
        (client?.name.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
        (project?.name.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
        (p.referenceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
        (p.notes?.toLowerCase().includes(searchTerm.toLowerCase()) || false);

      const matchesClient = clientFilter === 'All' || p.clientId === clientFilter;
      const matchesProject = projectFilter === 'All' || p.projectId === projectFilter;
      const matchesMethod = methodFilter === 'All' || p.paymentMethod === methodFilter;

      let matchesDate = true;
      if (startDateFilter && p.paymentDate < startDateFilter) matchesDate = false;
      if (endDateFilter && p.paymentDate > endDateFilter) matchesDate = false;

      return matchesSearch && matchesClient && matchesProject && matchesMethod && matchesDate;
    });
  }, [payments, clients, projects, searchTerm, clientFilter, projectFilter, methodFilter, startDateFilter, endDateFilter]);

  // Projects available for selected client in modal
  const availableProjects = useMemo(() => {
    if (!formData.clientId) return projects;
    return projects.filter(p => p.clientId === formData.clientId);
  }, [projects, formData.clientId]);

  const handleClientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cid = e.target.value;
    setFormData(prev => ({
      ...prev,
      clientId: cid,
      projectId: '', // reset project selection
    }));
  };

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pid = e.target.value;
    const proj = projects.find(p => p.id === pid);
    setFormData(prev => ({
      ...prev,
      projectId: pid,
      clientId: proj ? proj.clientId : prev.clientId,
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!formData.projectId) {
      setErrorMessage('Please select a valid project.');
      return;
    }

    const amountNum = parseFloat(formData.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setErrorMessage('Payment amount must be greater than $0.');
      return;
    }

    const result = await addPayment({
      clientId: formData.clientId,
      projectId: formData.projectId,
      amount: amountNum,
      paymentDate: formData.paymentDate,
      paymentMethod: formData.paymentMethod,
      referenceNumber: formData.referenceNumber || undefined,
      notes: formData.notes || undefined,
      createdBy: 'usr_admin_001',
    });

    if (!result.success) {
      setErrorMessage(result.error || 'Failed to record payment.');
      return;
    }

    setSuccessMessage(`Payment of $${amountNum.toLocaleString()} recorded successfully!`);
    setTimeout(() => {
      setIsModalOpen(false);
      setSuccessMessage(null);
      setFormData({
        clientId: '',
        projectId: '',
        amount: '',
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: 'Bank Transfer',
        referenceNumber: '',
        notes: '',
      });
    }, 800);
  };

  const handleStartEdit = (payment: Payment) => {
    setEditingPayment(payment);
    setEditFormData({
      amount: String(payment.amount),
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      referenceNumber: payment.referenceNumber || '',
      notes: payment.notes || '',
    });
    setEditErrorMessage(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;

    const amountNum = parseFloat(editFormData.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setEditErrorMessage('Payment amount must be greater than $0.');
      return;
    }

    // Overpayment check for the project
    if (editingPayment.projectId) {
      const proj = projects.find(p => p.id === editingPayment.projectId);
      if (proj) {
        // Other payments for this project (excluding the one being edited)
        const otherPaymentsTotal = payments
          .filter(p => p.projectId === proj.id && p.id !== editingPayment.id)
          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        
        const maxAllowed = Math.max(0, proj.totalAmount - otherPaymentsTotal);
        if (amountNum > maxAllowed) {
          setEditErrorMessage(
            `Updated payment of $${amountNum.toLocaleString()} exceeds allowable remaining balance of $${maxAllowed.toLocaleString()} for "${proj.name}".`
          );
          return;
        }
      }
    }

    await updatePayment(editingPayment.id, {
      amount: amountNum,
      paymentDate: editFormData.paymentDate,
      paymentMethod: editFormData.paymentMethod,
      referenceNumber: editFormData.referenceNumber || undefined,
      notes: editFormData.notes || undefined,
    });

    setEditingPayment(null);
  };

  const handleDelete = async (payment: Payment) => {
    if (window.confirm(`Are you sure you want to delete this payment record of $${payment.amount.toLocaleString()}? This will restore the remaining balance for the associated project.`)) {
      await deletePayment(payment.id);
      if (selectedPaymentForView?.id === payment.id) {
        setSelectedPaymentForView(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Payments & Revenue" 
        description="Track, record, and verify client payments and remaining project balances."
        action={
          <Button onClick={() => { setErrorMessage(null); setIsModalOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Record Payment
          </Button>
        }
      />

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-blue-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Received</p>
              <p className="text-2xl font-bold text-gray-900">${agencyMetrics.totalReceived.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-amber-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Outstanding</p>
              <p className="text-2xl font-bold text-amber-700">${agencyMetrics.totalOutstanding.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-emerald-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Contract Value</p>
              <p className="text-2xl font-bold text-emerald-700">${agencyMetrics.totalProjectValue.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-purple-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Transactions</p>
              <p className="text-2xl font-bold text-purple-700">{payments.length} Payments</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table and Filters */}
      <Card>
        <div className="p-4 border-b border-gray-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <Input 
                placeholder="Search by client, project, or ref #..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                icon={<Search className="h-4 w-4" />}
              />
            </div>

            <Select value={clientFilter} onChange={e => setClientFilter(e.target.value)}>
              <option value="All">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>

            <Select value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
              <option value="All">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>

            <Select value={methodFilter} onChange={e => setMethodFilter(e.target.value)}>
              <option value="All">All Payment Methods</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="JazzCash">JazzCash</option>
              <option value="Easypaisa">Easypaisa</option>
              <option value="Other">Other</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-gray-600">
            <span className="font-medium">Date Range:</span>
            <input 
              type="date" 
              value={startDateFilter} 
              onChange={e => setStartDateFilter(e.target.value)} 
              className="border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-blue-500"
            />
            <span>to</span>
            <input 
              type="date" 
              value={endDateFilter} 
              onChange={e => setEndDateFilter(e.target.value)} 
              className="border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-blue-500"
            />
            {(searchTerm || clientFilter !== 'All' || projectFilter !== 'All' || methodFilter !== 'All' || startDateFilter || endDateFilter) && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setSearchTerm('');
                  setClientFilter('All');
                  setProjectFilter('All');
                  setMethodFilter('All');
                  setStartDateFilter('');
                  setEndDateFilter('');
                }}
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Ref Number</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="w-[120px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPayments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                  No payment records found matching criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredPayments.map((payment) => {
                const client = clients.find(c => c.id === payment.clientId);
                const project = projects.find(p => p.id === payment.projectId);
                return (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <span className="text-sm font-medium text-gray-900">
                        {new Date(payment.paymentDate).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-semibold text-gray-900">{client?.name || 'Unknown'}</span>
                      <p className="text-xs text-gray-500">{client?.businessName}</p>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-700 font-medium">{project?.name || 'Unknown'}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-bold text-emerald-600">
                        +${payment.amount.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        {payment.paymentMethod}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-mono text-gray-600">{payment.referenceNumber || '—'}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-gray-500 truncate max-w-xs block">{payment.notes || '—'}</span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex justify-end items-center gap-1">
                        <button
                          onClick={() => setSelectedPaymentForView(payment)}
                          title="View Details"
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleStartEdit(payment)}
                          title="Edit Payment"
                          className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(payment)}
                          title="Delete Payment"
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

      {/* Record Payment Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Verified Payment">
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle className="h-4 w-4 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Client *</label>
            <Select value={formData.clientId} onChange={handleClientChange} required>
              <option value="">-- Choose Client --</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.businessName})</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Project *</label>
            <Select value={formData.projectId} onChange={handleProjectChange} required>
              <option value="">-- Choose Project --</option>
              {availableProjects.map(p => (
                <option key={p.id} value={p.id}>{p.name} (Total: ${p.totalAmount.toLocaleString()})</option>
              ))}
            </Select>
          </div>

          {/* Real Financial Summary Calculation Preview for selected project */}
          {selectedProject && selectedProjectFinancials && (
            <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-lg text-xs space-y-1.5">
              <div className="font-semibold text-blue-900">Project Financial Status:</div>
              <div className="flex justify-between text-gray-700">
                <span>Contract Total:</span>
                <span className="font-medium">${selectedProjectFinancials.totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Already Received ({selectedProjectFinancials.paymentCount} payments):</span>
                <span className="font-medium text-emerald-600">${selectedProjectFinancials.totalReceived.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-blue-200 pt-1 text-blue-950 font-bold">
                <span>Remaining Balance Allowable:</span>
                <span className="text-amber-700">${selectedProjectFinancials.remainingBalance.toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($) *</label>
              <Input 
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="e.g. 10000"
                value={formData.amount}
                onChange={e => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date *</label>
              <Input 
                type="date"
                required
                value={formData.paymentDate}
                onChange={e => setFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
              <Select 
                value={formData.paymentMethod}
                onChange={e => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                required
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Easypaisa">Easypaisa</option>
                <option value="Other">Other</option>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reference / Transaction #</label>
              <Input 
                placeholder="e.g. TXN-98421"
                value={formData.referenceNumber}
                onChange={e => setFormData(prev => ({ ...prev, referenceNumber: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes / Description</label>
            <Input 
              placeholder="e.g. Milestone 1 upfront payment"
              value={formData.notes}
              onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Save Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Payment Details Modal */}
      {selectedPaymentForView && (
        <Modal 
          isOpen={Boolean(selectedPaymentForView)} 
          onClose={() => setSelectedPaymentForView(null)} 
          title="Payment Record Details"
        >
          {(() => {
            const client = clients.find(c => c.id === selectedPaymentForView.clientId);
            const project = projects.find(p => p.id === selectedPaymentForView.projectId);
            return (
              <div className="space-y-4">
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
                  <span className="text-xs uppercase tracking-wider text-emerald-700 font-semibold block">Total Amount Paid</span>
                  <span className="text-3xl font-bold text-emerald-700 mt-1 block">
                    ${selectedPaymentForView.amount.toLocaleString()}
                  </span>
                  <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                    Settled via {selectedPaymentForView.paymentMethod}
                  </span>
                </div>

                <div className="space-y-2.5 text-sm bg-gray-50 rounded-lg p-3">
                  <div className="flex justify-between py-1 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">Payment ID:</span>
                    <span className="font-mono text-gray-800">{selectedPaymentForView.id}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">Client:</span>
                    <span className="font-semibold text-gray-900">{client?.name || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">Project:</span>
                    <span className="font-semibold text-gray-900">{project?.name || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">Payment Date:</span>
                    <span className="text-gray-800">{new Date(selectedPaymentForView.paymentDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">Reference Number:</span>
                    <span className="font-mono text-gray-800">{selectedPaymentForView.referenceNumber || 'None'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">Notes:</span>
                    <span className="text-gray-800">{selectedPaymentForView.notes || 'None'}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-500 font-medium">Logged At:</span>
                    <span className="text-gray-600 text-xs">{new Date(selectedPaymentForView.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex justify-between gap-2 pt-3 border-t border-gray-100">
                  <Button 
                    variant="danger" 
                    size="sm" 
                    onClick={() => handleDelete(selectedPaymentForView)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Delete
                  </Button>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        const p = selectedPaymentForView;
                        setSelectedPaymentForView(null);
                        handleStartEdit(p);
                      }}
                    >
                      <Edit2 className="h-4 w-4 mr-1" /> Edit
                    </Button>
                    <Button size="sm" onClick={() => setSelectedPaymentForView(null)}>
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}

      {/* Edit Payment Modal */}
      {editingPayment && (
        <Modal 
          isOpen={Boolean(editingPayment)} 
          onClose={() => setEditingPayment(null)} 
          title="Edit Payment Record"
        >
          <form onSubmit={handleEditSubmit} className="space-y-4">
            {editErrorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{editErrorMessage}</span>
              </div>
            )}

            {(() => {
              const project = projects.find(p => p.id === editingPayment.projectId);
              const client = clients.find(c => c.id === editingPayment.clientId);
              const otherPaymentsTotal = payments
                .filter(p => p.projectId === editingPayment.projectId && p.id !== editingPayment.id)
                .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
              const maxAllowed = project ? Math.max(0, project.totalAmount - otherPaymentsTotal) : 0;

              return (
                <>
                  <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex justify-between text-gray-700">
                      <span>Client:</span>
                      <span className="font-semibold">{client?.name || 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between text-gray-700">
                      <span>Project:</span>
                      <span className="font-semibold">{project?.name || 'Unknown'}</span>
                    </div>
                    {project && (
                      <div className="flex justify-between text-blue-900 border-t border-gray-200 pt-1 font-medium">
                        <span>Allowable Maximum for this Project:</span>
                        <span className="font-bold text-blue-700">${maxAllowed.toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($) *</label>
                      <Input 
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={editFormData.amount}
                        onChange={e => setEditFormData(prev => ({ ...prev, amount: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date *</label>
                      <Input 
                        type="date"
                        required
                        value={editFormData.paymentDate}
                        onChange={e => setEditFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
                      <Select 
                        value={editFormData.paymentMethod}
                        onChange={e => setEditFormData(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                        required
                      >
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cash">Cash</option>
                        <option value="JazzCash">JazzCash</option>
                        <option value="Easypaisa">Easypaisa</option>
                        <option value="Other">Other</option>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Reference / Transaction #</label>
                      <Input 
                        placeholder="e.g. TXN-98421"
                        value={editFormData.referenceNumber}
                        onChange={e => setEditFormData(prev => ({ ...prev, referenceNumber: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes / Description</label>
                    <Input 
                      placeholder="e.g. Milestone 1 payment"
                      value={editFormData.notes}
                      onChange={e => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                    <Button type="button" variant="outline" onClick={() => setEditingPayment(null)}>
                      Cancel
                    </Button>
                    <Button type="submit">
                      Update Payment
                    </Button>
                  </div>
                </>
              );
            })()}
          </form>
        </Modal>
      )}
    </div>
  );
}
