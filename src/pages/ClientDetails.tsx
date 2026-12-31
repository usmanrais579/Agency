import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppContext } from '@/store/AppContext';
import { ArrowLeft, Edit2, Archive, Trash2, Phone, Mail, MapPin, Globe, Calendar, Plus, CheckCircle2, Clock, Building2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { calculateClientFinancials } from '@/lib/financials';
import { ClientStatus } from '@/types';

export function ClientDetails() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const { 
    clients, 
    projects, 
    payments, 
    followUps, 
    users, 
    updateClient, 
    archiveClient, 
    deleteClient, 
    addFollowUp, 
    updateFollowUp 
  } = useAppContext();

  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const client = clients.find(c => c.id === clientId);

  const [editFormData, setEditFormData] = useState({
    name: '',
    businessName: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    arrivalDate: '',
    source: 'Website',
    status: 'Lead' as ClientStatus,
    notes: '',
  });

  const [followUpForm, setFollowUpForm] = useState({
    followUpDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    followUpType: 'Call',
    notes: '',
    assignedUserId: 'usr_admin_001',
  });

  const clientProjects = useMemo(() => projects.filter(p => p.clientId === clientId), [projects, clientId]);
  const clientFollowUps = useMemo(() => followUps.filter(f => f.clientId === clientId), [followUps, clientId]);

  const financials = useMemo(() => {
    if (!clientId) return { totalProjectValue: 0, totalReceived: 0, totalOutstanding: 0, projectCount: 0, activeProjectCount: 0, completedProjectCount: 0 };
    return calculateClientFinancials(clientId, projects, payments);
  }, [clientId, projects, payments]);

  if (!client) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-gray-700">Client not found</h2>
        <p className="text-sm text-gray-500">The requested client record does not exist or was removed.</p>
        <Button onClick={() => navigate('/clients')}>Back to Clients</Button>
      </div>
    );
  }

  const openEditModal = () => {
    setEditFormData({
      name: client.name,
      businessName: client.businessName || '',
      phone: client.phone || '',
      whatsapp: client.whatsapp || '',
      email: client.email || '',
      address: client.address || '',
      arrivalDate: (client.arrivalDate || client.registrationDate || new Date().toISOString()).split('T')[0],
      source: client.source || 'Website',
      status: client.status,
      notes: client.notes || '',
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    await updateClient(clientId, {
      name: editFormData.name,
      businessName: editFormData.businessName,
      phone: editFormData.phone,
      whatsapp: editFormData.whatsapp,
      email: editFormData.email,
      address: editFormData.address,
      arrivalDate: editFormData.arrivalDate,
      registrationDate: editFormData.arrivalDate,
      source: editFormData.source,
      status: editFormData.status,
      notes: editFormData.notes,
    });
    setIsEditModalOpen(false);
  };

  const handleArchive = async () => {
    if (confirm(`Are you sure you want to archive client "${client.name}"?`)) {
      await archiveClient(client.id);
    }
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to permanently delete client "${client.name}"? This action cannot be undone.`)) {
      await deleteClient(client.id);
      navigate('/clients');
    }
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    await addFollowUp({
      clientId,
      followUpDate: followUpForm.followUpDate,
      followUpType: followUpForm.followUpType,
      notes: followUpForm.notes,
      assignedUserId: followUpForm.assignedUserId,
      status: 'Pending',
    });
    setIsFollowUpModalOpen(false);
    setFollowUpForm({
      followUpDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      followUpType: 'Call',
      notes: '',
      assignedUserId: 'usr_admin_001',
    });
  };

  const arrivalDisplay = client.arrivalDate || client.registrationDate;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 mb-2">
        <button 
          onClick={() => navigate('/clients')}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
          title="Back to Clients"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <PageHeader 
          title={client.name}
          description={client.businessName ? `${client.businessName} • Client Profile & Account History` : 'Client Profile & Account History'}
          action={
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={openEditModal}>
                <Edit2 className="h-4 w-4 mr-1.5" /> Edit Client
              </Button>
              {client.status !== 'Archived' && (
                <Button variant="outline" onClick={handleArchive}>
                  <Archive className="h-4 w-4 mr-1.5" /> Archive
                </Button>
              )}
              <Button 
                variant="danger" 
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4 mr-1.5" /> Delete
              </Button>
            </div>
          }
        />
      </div>

      {/* Financial Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3 bg-white border-gray-100">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Total Project Value</p>
          <p className="text-lg font-bold text-gray-900">${financials.totalProjectValue.toLocaleString()}</p>
        </Card>
        <Card className="p-3 bg-white border-gray-100">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Amount Received</p>
          <p className="text-lg font-bold text-emerald-600">${financials.totalReceived.toLocaleString()}</p>
        </Card>
        <Card className="p-3 bg-white border-gray-100">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Remaining Balance</p>
          <p className={`text-lg font-bold ${financials.totalOutstanding > 0 ? 'text-red-600' : 'text-gray-900'}`}>
            ${financials.totalOutstanding.toLocaleString()}
          </p>
        </Card>
        <Card className="p-3 bg-white border-gray-100">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Total Projects</p>
          <p className="text-lg font-bold text-gray-900">{financials.projectCount}</p>
        </Card>
        <Card className="p-3 bg-white border-gray-100">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Active Projects</p>
          <p className="text-lg font-bold text-blue-600">{financials.activeProjectCount}</p>
        </Card>
        <Card className="p-3 bg-white border-gray-100">
          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Completed</p>
          <p className="text-lg font-bold text-purple-600">{financials.completedProjectCount}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Client Info Card */}
        <Card className="md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>Client Details</CardTitle>
            <Button variant="ghost" size="sm" onClick={openEditModal}>
              <Edit2 className="h-3.5 w-3.5 mr-1" /> Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
              <Badge variant={
                client.status === 'Active' ? 'success' : 
                client.status === 'Lead' ? 'info' : 
                client.status === 'Completed' ? 'default' : 
                client.status === 'Archived' ? 'danger' : 'warning'
              }>
                {client.status}
              </Badge>
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                Arrived: {arrivalDisplay ? new Date(arrivalDisplay).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Client Name</p>
                <p className="text-sm font-semibold text-gray-900 mt-0.5">{client.name}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Company / Business</p>
                <p className="text-sm text-gray-800 flex items-center gap-1 mt-0.5">
                  <Building2 className="h-3.5 w-3.5 text-gray-400" />
                  {client.businessName || 'Individual Client'}
                </p>
              </div>

              {client.email && (
                <div className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase">Email</p>
                    <a href={`mailto:${client.email}`} className="text-sm text-blue-600 hover:underline">{client.email}</a>
                  </div>
                </div>
              )}

              {client.phone && (
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase">Phone</p>
                    <p className="text-sm text-gray-700">{client.phone}</p>
                  </div>
                </div>
              )}

              {client.whatsapp && (
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-green-600 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase">WhatsApp</p>
                    <p className="text-sm text-gray-700">{client.whatsapp}</p>
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Arrival Date</p>
                <p className="text-sm text-gray-700 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  {arrivalDisplay ? new Date(arrivalDisplay).toLocaleDateString() : '—'}
                </p>
              </div>

              {client.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase">Office Address</p>
                    <p className="text-sm text-gray-700">{client.address}</p>
                  </div>
                </div>
              )}

              {client.source && (
                <div className="flex items-start gap-2.5">
                  <Globe className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase">Acquisition Source</p>
                    <p className="text-sm text-gray-700">{client.source}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Notes & Details</p>
              {client.notes ? (
                <p className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 p-2.5 rounded-md border border-gray-100">
                  {client.notes}
                </p>
              ) : (
                <p className="text-xs text-gray-400 italic">No notes recorded for this client.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Projects & Follow-ups */}
        <div className="md:col-span-2 space-y-6">
          {/* Projects Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Client Projects ({clientProjects.length})</CardTitle>
                <p className="text-xs text-gray-500 mt-0.5">Projects and financial balances contracted with this client.</p>
              </div>
              <Button size="sm" onClick={() => navigate(`/projects?clientId=${client.id}`)}>
                <Plus className="h-4 w-4 mr-1" /> New Project
              </Button>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead className="text-right">Project Value</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Remaining Balance</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientProjects.map(project => {
                  const balance = Math.max(0, (Number(project.totalAmount) || 0) - (Number(project.amountReceived) || 0));
                  return (
                    <TableRow 
                      key={project.id} 
                      className="cursor-pointer hover:bg-gray-50/75" 
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <TableCell>
                        <p className="font-semibold text-gray-900">{project.name}</p>
                        <p className="text-xs text-gray-500">
                          Due {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : 'N/A'}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="text-xs font-semibold text-gray-900">
                          ${(Number(project.totalAmount) || 0).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="text-xs font-semibold text-emerald-600">
                          ${(Number(project.amountReceived) || 0).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={`text-xs font-bold ${balance > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                          ${balance.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          project.status === 'Completed' ? 'success' : 
                          project.status === 'In Progress' ? 'info' : 'default'
                        }>
                          {project.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {clientProjects.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-gray-500 text-sm">
                      No projects currently recorded for this client.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>

          {/* Follow-ups and Reminders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Follow-ups & Reminders ({clientFollowUps.length})
                </CardTitle>
                <p className="text-xs text-gray-500 mt-0.5">Scheduled client communication and check-ins.</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setIsFollowUpModalOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Add Reminder
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {clientFollowUps.length === 0 ? (
                  <p className="text-sm text-gray-500 py-4 text-center">No follow-ups scheduled for this client.</p>
                ) : (
                  clientFollowUps.map(fu => {
                    const assignedUser = users.find(u => u.id === fu.assignedUserId);
                    return (
                      <div key={fu.id} className="p-3 rounded-lg border border-gray-100 flex items-center justify-between bg-gray-50/50 hover:bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${fu.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                            {fu.status === 'Completed' ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {fu.followUpType} — <span className="text-gray-500">{new Date(fu.followUpDate).toLocaleDateString()}</span>
                            </p>
                            <p className="text-xs text-gray-600 mt-0.5">{fu.notes || 'No notes added.'}</p>
                            <p className="text-xs text-gray-400 mt-0.5">Assigned to: {assignedUser?.name || 'Staff'}</p>
                          </div>
                        </div>
                        <div>
                          {fu.status === 'Pending' ? (
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="text-xs text-green-700 hover:text-green-800 hover:bg-green-50"
                              onClick={() => updateFollowUp(fu.id, { status: 'Completed' })}
                            >
                              Mark Done
                            </Button>
                          ) : (
                            <Badge variant="success">Completed</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Client Modal */}
      <Modal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        title="Edit Client Information"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client Name *</label>
              <Input 
                required 
                value={editFormData.name} 
                onChange={e => setEditFormData(prev => ({ ...prev, name: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company / Business *</label>
              <Input 
                required 
                value={editFormData.businessName} 
                onChange={e => setEditFormData(prev => ({ ...prev, businessName: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
              <Input 
                required 
                value={editFormData.phone} 
                onChange={e => setEditFormData(prev => ({ ...prev, phone: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp</label>
              <Input 
                value={editFormData.whatsapp} 
                onChange={e => setEditFormData(prev => ({ ...prev, whatsapp: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <Input 
                required 
                type="email" 
                value={editFormData.email} 
                onChange={e => setEditFormData(prev => ({ ...prev, email: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Arrival Date *</label>
              <Input 
                required 
                type="date" 
                value={editFormData.arrivalDate} 
                onChange={e => setEditFormData(prev => ({ ...prev, arrivalDate: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <Select 
                value={editFormData.status} 
                onChange={e => setEditFormData(prev => ({ ...prev, status: e.target.value as ClientStatus }))}
              >
                <option value="Lead">Lead</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Completed">Completed</option>
                <option value="Archived">Archived</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Acquisition Source</label>
              <Select 
                value={editFormData.source} 
                onChange={e => setEditFormData(prev => ({ ...prev, source: e.target.value }))}
              >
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Office Address</label>
              <Input 
                value={editFormData.address} 
                onChange={e => setEditFormData(prev => ({ ...prev, address: e.target.value }))} 
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={3}
                value={editFormData.notes}
                onChange={e => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Follow-Up Modal */}
      <Modal isOpen={isFollowUpModalOpen} onClose={() => setIsFollowUpModalOpen(false)} title="Schedule Client Follow-up">
        <form onSubmit={handleAddFollowUp} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Date *</label>
              <Input 
                type="date"
                required
                value={followUpForm.followUpDate}
                onChange={e => setFollowUpForm(prev => ({ ...prev, followUpDate: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
              <Select 
                value={followUpForm.followUpType}
                onChange={e => setFollowUpForm(prev => ({ ...prev, followUpType: e.target.value }))}
              >
                <option value="Call">Call</option>
                <option value="Contract Review">Contract Review</option>
                <option value="Performance Demo">Performance Demo</option>
                <option value="Payment Reminder">Payment Reminder</option>
                <option value="Meeting">Meeting</option>
                <option value="Email">Email</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
            <Select 
              value={followUpForm.assignedUserId}
              onChange={e => setFollowUpForm(prev => ({ ...prev, assignedUserId: e.target.value }))}
            >
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes / Agenda *</label>
            <Input 
              required
              placeholder="e.g. Discuss renewal of social media retainer"
              value={followUpForm.notes}
              onChange={e => setFollowUpForm(prev => ({ ...prev, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsFollowUpModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Save Follow-up
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
