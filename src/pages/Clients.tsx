import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Plus, Search, Edit2, Eye, Archive, Trash2, Calendar, Phone, Mail, Building2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAppContext } from '@/store/AppContext';
import { Modal } from '@/components/ui/Modal';
import { Client, ClientStatus } from '@/types';

export function Clients() {
  const navigate = useNavigate();
  const { clients, projects, payments, addClient, updateClient, archiveClient, deleteClient } = useAppContext();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    businessName: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    arrivalDate: new Date().toISOString().split('T')[0],
    registrationDate: new Date().toISOString().split('T')[0],
    source: 'Website',
    status: 'Lead' as ClientStatus,
    notes: ''
  });

  const filteredClients = useMemo(() => {
    return clients.filter(client => {
      const matchesSearch = 
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phone.includes(searchTerm) ||
        (client.notes && client.notes.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = statusFilter === 'All' || client.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [clients, searchTerm, statusFilter]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addClient({
      name: formData.name,
      businessName: formData.businessName,
      phone: formData.phone,
      whatsapp: formData.whatsapp,
      email: formData.email,
      address: formData.address,
      arrivalDate: formData.arrivalDate,
      registrationDate: formData.arrivalDate || formData.registrationDate,
      source: formData.source,
      status: formData.status,
      notes: formData.notes
    });
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClient) {
      await updateClient(editingClient.id, {
        name: formData.name,
        businessName: formData.businessName,
        phone: formData.phone,
        whatsapp: formData.whatsapp,
        email: formData.email,
        address: formData.address,
        arrivalDate: formData.arrivalDate,
        registrationDate: formData.arrivalDate || formData.registrationDate,
        source: formData.source,
        status: formData.status,
        notes: formData.notes
      });
      setIsEditModalOpen(false);
      setEditingClient(null);
      resetForm();
    }
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    const resolvedArrivalDate = (client.arrivalDate || client.registrationDate || new Date().toISOString()).split('T')[0];
    setFormData({
      name: client.name,
      businessName: client.businessName || '',
      phone: client.phone || '',
      whatsapp: client.whatsapp || '',
      email: client.email || '',
      address: client.address || '',
      arrivalDate: resolvedArrivalDate,
      registrationDate: (client.registrationDate || new Date().toISOString()).split('T')[0],
      source: client.source || 'Website',
      status: client.status,
      notes: client.notes || ''
    });
    setIsEditModalOpen(true);
  };

  const handleArchive = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to archive client "${name}"?`)) {
      await archiveClient(id);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to permanently delete client "${name}"? This action cannot be undone.`)) {
      await deleteClient(id);
    }
  };

  const resetForm = () => {
    const today = new Date().toISOString().split('T')[0];
    setFormData({
      name: '',
      businessName: '',
      phone: '',
      whatsapp: '',
      email: '',
      address: '',
      arrivalDate: today,
      registrationDate: today,
      source: 'Website',
      status: 'Lead',
      notes: ''
    });
  };

  const getClientStats = (clientId: string) => {
    const clientProjects = projects.filter(p => p.clientId === clientId && p.status !== 'Cancelled');
    const clientPayments = payments.filter(p => p.clientId === clientId);
    
    const totalProjectValue = clientProjects.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    const totalReceived = clientPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const remainingBalance = Math.max(0, totalProjectValue - totalReceived);

    return {
      projectCount: clientProjects.length,
      totalProjectValue,
      totalReceived,
      remainingBalance
    };
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Clients" 
        description="Comprehensive client accounts, business details, arrival dates, and project portfolios."
        action={
          <Button onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4">
          <div className="w-full sm:w-96">
            <Input 
              placeholder="Search by client, business, email, phone..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Lead">Lead</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Completed">Completed</option>
              <option value="Archived">Archived</option>
            </Select>
          </div>
          {(searchTerm || statusFilter !== 'All') && (
            <Button variant="ghost" onClick={() => { setSearchTerm(''); setStatusFilter('All'); }}>
              Clear Filters
            </Button>
          )}
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client & Business</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Arrival Date</TableHead>
              <TableHead className="text-center">Projects</TableHead>
              <TableHead className="text-right">Project Value</TableHead>
              <TableHead className="text-right">Received</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[140px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredClients.map((client) => {
              const stats = getClientStats(client.id);
              const arrivalDisplay = client.arrivalDate || client.registrationDate;
              return (
                <TableRow key={client.id} className="hover:bg-gray-50/50">
                  <TableCell>
                    <div>
                      <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                        {client.name}
                      </p>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="h-3 w-3 text-gray-400" />
                        {client.businessName || 'Individual / Personal'}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs space-y-0.5">
                      <p className="text-gray-900 flex items-center gap-1">
                        <Mail className="h-3 w-3 text-gray-400" />
                        {client.email || '—'}
                      </p>
                      <p className="text-gray-500 flex items-center gap-1">
                        <Phone className="h-3 w-3 text-gray-400" />
                        {client.phone || '—'}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-gray-600 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-gray-400" />
                      {arrivalDisplay ? new Date(arrivalDisplay).toLocaleDateString() : '—'}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span 
                      onClick={() => navigate(`/projects?client=${client.id}`)}
                      className="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 cursor-pointer hover:bg-blue-100"
                      title="View Client Projects"
                    >
                      {stats.projectCount}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs font-medium text-gray-900">
                      ${stats.totalProjectValue.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs font-medium text-emerald-600">
                      ${stats.totalReceived.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={`text-xs font-bold ${stats.remainingBalance > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                      ${stats.remainingBalance.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      client.status === 'Active' ? 'success' : 
                      client.status === 'Lead' ? 'info' : 
                      client.status === 'Completed' ? 'default' :
                      client.status === 'Archived' ? 'danger' : 'warning'
                    }>
                      {client.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => navigate(`/clients/${client.id}`)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                        title="View Full Profile & Financials"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => openEditModal(client)}
                        className="p-1.5 text-gray-400 hover:text-emerald-600 rounded-md hover:bg-emerald-50 transition-colors"
                        title="Edit Client"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {client.status !== 'Archived' && (
                        <button 
                          onClick={() => handleArchive(client.id, client.name)}
                          className="p-1.5 text-gray-400 hover:text-amber-600 rounded-md hover:bg-amber-50 transition-colors"
                          title="Archive Client"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <button 
                        onClick={() => handleDelete(client.id, client.name)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        title="Permanently Delete Client"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredClients.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-gray-500 text-sm">
                  No client records found matching your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Client Form Modal (Used for Add and Edit) */}
      <Modal 
        isOpen={isAddModalOpen || isEditModalOpen} 
        onClose={() => {
          setIsAddModalOpen(false); 
          setIsEditModalOpen(false); 
          resetForm();
          setEditingClient(null);
        }} 
        title={isEditModalOpen ? "Edit Client Profile" : "Add New Client"}
      >
        <form onSubmit={isEditModalOpen ? handleEditSubmit : handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client Name *</label>
              <Input required name="name" value={formData.name} onChange={handleInputChange} placeholder="e.g. John Doe" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company / Business Name *</label>
              <Input required name="businessName" value={formData.businessName} onChange={handleInputChange} placeholder="e.g. Acme Corp" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
              <Input required name="phone" value={formData.phone} onChange={handleInputChange} placeholder="+1 (555) 012-3456" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp</label>
              <Input name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} placeholder="+1 (555) 012-3456" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
              <Input required type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="client@company.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Arrival / Onboarding Date *</label>
              <Input required type="date" name="arrivalDate" value={formData.arrivalDate} onChange={handleInputChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Relationship Status</label>
              <Select name="status" value={formData.status} onChange={handleInputChange}>
                <option value="Lead">Lead</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Completed">Completed</option>
                <option value="Archived">Archived</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Acquisition Source</label>
              <Select name="source" value={formData.source} onChange={handleInputChange}>
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Social Media">Social Media</option>
                <option value="Cold Outreach">Cold Outreach</option>
                <option value="Walk-in">Walk-in</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Office / Billing Address</label>
              <Input name="address" value={formData.address} onChange={handleInputChange} placeholder="123 Business Boulevard, Suite 400" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Client Notes & Requirements</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={3}
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="Key requirements, client goals, marketing preferences..."
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingClient(null); }}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditModalOpen ? 'Save Changes' : 'Create Client'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
