import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Plus, Search, Edit2, Eye, Trash2, Archive, Calendar, Building2, Layers } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAppContext } from '@/store/AppContext';
import { Modal } from '@/components/ui/Modal';
import { Project, ProjectStatus, Priority } from '@/types';
import { calculateProjectFinancials } from '@/lib/financials';

export function Projects() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialClientId = searchParams.get('client') || searchParams.get('clientId') || 'All';

  const { projects, clients, services, users, payments, addProject, updateProject, archiveProject, deleteProject } = useAppContext();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [clientFilter, setClientFilter] = useState<string>(initialClientId);
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    clientId: '',
    description: '',
    serviceIds: [] as string[],
    startDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    totalAmount: 0,
    status: 'Planned' as ProjectStatus,
    priority: 'Medium' as Priority,
    assignedTeamMemberId: '',
    notes: ''
  });

  const filteredProjects = useMemo(() => {
    return projects.filter(project => {
      const client = clients.find(c => c.id === project.clientId);
      const matchesSearch = 
        project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (project.description && project.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (project.notes && project.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client && client.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client && client.businessName && client.businessName.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesStatus = 
        statusFilter === 'All' || 
        project.status === statusFilter || 
        (statusFilter === 'Planned' && project.status === 'Planning') ||
        (statusFilter === 'Planning' && project.status === 'Planned');

      const matchesClient = clientFilter === 'All' || project.clientId === clientFilter;
      const matchesPriority = priorityFilter === 'All' || project.priority === priorityFilter;
      
      return matchesSearch && matchesStatus && matchesClient && matchesPriority;
    });
  }, [projects, clients, searchTerm, statusFilter, clientFilter, priorityFilter]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'totalAmount' ? Math.max(0, Number(value) || 0) : value }));
  };

  const handleServiceToggle = (serviceId: string) => {
    setFormData(prev => {
      const isSelected = prev.serviceIds.includes(serviceId);
      if (isSelected) {
        return { ...prev, serviceIds: prev.serviceIds.filter(id => id !== serviceId) };
      } else {
        return { ...prev, serviceIds: [...prev.serviceIds, serviceId] };
      }
    });
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId) {
      alert("Please select a client for this project.");
      return;
    }
    if (formData.dueDate && formData.dueDate < formData.startDate) {
      alert("Due date cannot be earlier than start date.");
      return;
    }
    if (formData.totalAmount < 0) {
      alert("Total amount cannot be negative.");
      return;
    }
    if (formData.serviceIds.length === 0) {
      alert("Please select at least one service for this project.");
      return;
    }
    
    await addProject({
      name: formData.name,
      clientId: formData.clientId,
      description: formData.description,
      serviceIds: formData.serviceIds,
      startDate: formData.startDate,
      dueDate: formData.dueDate || formData.startDate,
      totalAmount: formData.totalAmount,
      status: formData.status,
      priority: formData.priority,
      assignedTeamMemberId: formData.assignedTeamMemberId || (users[0]?.id || 'usr_admin_001'),
      notes: formData.notes
    });
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProject) {
      if (formData.dueDate && formData.dueDate < formData.startDate) {
        alert("Due date cannot be earlier than start date.");
        return;
      }
      if (formData.totalAmount < 0) {
        alert("Total amount cannot be negative.");
        return;
      }

      await updateProject(editingProject.id, {
        name: formData.name,
        clientId: formData.clientId,
        description: formData.description,
        serviceIds: formData.serviceIds,
        startDate: formData.startDate,
        dueDate: formData.dueDate || formData.startDate,
        totalAmount: formData.totalAmount,
        status: formData.status,
        priority: formData.priority,
        assignedTeamMemberId: formData.assignedTeamMemberId,
        notes: formData.notes
      });
      setIsEditModalOpen(false);
      setEditingProject(null);
      resetForm();
    }
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      clientId: project.clientId,
      description: project.description || '',
      serviceIds: project.serviceIds || [],
      startDate: (project.startDate || new Date().toISOString()).split('T')[0],
      dueDate: (project.dueDate || project.deadline || '').split('T')[0],
      totalAmount: Number(project.totalAmount) || 0,
      status: (project.status === 'Planning' ? 'Planned' : project.status) as ProjectStatus,
      priority: project.priority || 'Medium',
      assignedTeamMemberId: project.assignedTeamMemberId || '',
      notes: project.notes || ''
    });
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to permanently delete project "${name}"? All associated tasks will also be removed.`)) {
      await deleteProject(id);
    }
  };

  const handleArchive = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to archive / cancel project "${name}"?`)) {
      await archiveProject(id);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      clientId: '',
      description: '',
      serviceIds: [],
      startDate: new Date().toISOString().split('T')[0],
      dueDate: '',
      totalAmount: 0,
      status: 'Planned',
      priority: 'Medium',
      assignedTeamMemberId: '',
      notes: ''
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Projects" 
        description="Track active client engagements, contract deliverables, milestones, and revenue."
        action={
          <Button onClick={() => { resetForm(); setIsAddModalOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4 flex-wrap">
          <div className="w-full sm:w-80">
            <Input 
              placeholder="Search by project, client, notes..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Planned">Planned</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </Select>
          </div>
          <div className="w-full sm:w-52">
            <Select value={clientFilter} onChange={e => setClientFilter(e.target.value)}>
              <option value="All">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.businessName || 'Individual'})</option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-40">
            <Select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </div>
          {(searchTerm || statusFilter !== 'All' || clientFilter !== 'All' || priorityFilter !== 'All') && (
            <Button variant="ghost" onClick={() => { setSearchTerm(''); setStatusFilter('All'); setClientFilter('All'); setPriorityFilter('All'); }}>
              Clear Filters
            </Button>
          )}
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project & Client</TableHead>
              <TableHead>Services</TableHead>
              <TableHead>Timeline</TableHead>
              <TableHead className="text-right">Project Value</TableHead>
              <TableHead className="text-right">Received</TableHead>
              <TableHead className="text-right">Remaining Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[140px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProjects.map((project) => {
              const client = clients.find(c => c.id === project.clientId);
              const fin = calculateProjectFinancials(project, payments);
              const projServices = services.filter(s => project.serviceIds?.includes(s.id));

              return (
                <TableRow key={project.id} className="hover:bg-gray-50/50">
                  <TableCell>
                    <div>
                      <p 
                        className="font-semibold text-gray-900 cursor-pointer hover:text-blue-600"
                        onClick={() => navigate(`/projects/${project.id}`)}
                      >
                        {project.name}
                      </p>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <Building2 className="h-3 w-3 text-gray-400" />
                        {client?.name || 'Unassigned'} {client?.businessName ? `(${client.businessName})` : ''}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {projServices.map(s => (
                        <span key={s.id} className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-700">
                          {s.name}
                        </span>
                      ))}
                      {projServices.length === 0 && (
                        <span className="text-xs text-gray-400 italic">No services linked</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-gray-600 space-y-0.5">
                      <p className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-gray-400" />
                        Due {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : 'N/A'}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        Start {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs font-semibold text-gray-900">
                      ${fin.totalAmount.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs font-semibold text-emerald-600">
                      ${fin.totalReceived.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={`text-xs font-bold ${fin.remainingBalance > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                      ${fin.remainingBalance.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      project.status === 'Completed' ? 'success' : 
                      project.status === 'In Progress' ? 'info' : 
                      project.status === 'Cancelled' ? 'danger' : 
                      project.status === 'On Hold' ? 'warning' : 'default'
                    }>
                      {project.status === 'Planning' ? 'Planned' : project.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => navigate(`/projects/${project.id}`)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                        title="View Details & Payments"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => openEditModal(project)}
                        className="p-1.5 text-gray-400 hover:text-emerald-600 rounded-md hover:bg-emerald-50 transition-colors"
                        title="Edit Project"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {project.status !== 'Cancelled' && (
                        <button 
                          onClick={() => handleArchive(project.id, project.name)}
                          className="p-1.5 text-gray-400 hover:text-amber-600 rounded-md hover:bg-amber-50 transition-colors"
                          title="Archive / Cancel Project"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <button 
                        onClick={() => handleDelete(project.id, project.name)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        title="Permanently Delete Project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredProjects.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-gray-500 text-sm">
                  No projects found matching the filter criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Project Add / Edit Modal */}
      <Modal 
        isOpen={isAddModalOpen || isEditModalOpen} 
        onClose={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingProject(null); }} 
        title={isEditModalOpen ? "Edit Project Details" : "Create New Project"}
      >
        <form onSubmit={isEditModalOpen ? handleEditSubmit : handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
              <Input 
                required 
                placeholder="e.g. Q3 Brand Transformation" 
                name="name" 
                value={formData.name} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client Association *</label>
              <Select required name="clientId" value={formData.clientId} onChange={handleInputChange}>
                <option value="">Select a Client</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.businessName || 'Individual'})</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Project Value ($) *</label>
              <Input 
                required 
                type="number" 
                min="0"
                step="1"
                placeholder="0" 
                name="totalAmount" 
                value={formData.totalAmount} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
              <Input 
                required 
                type="date" 
                name="startDate" 
                value={formData.startDate} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
              <Input 
                required 
                type="date" 
                name="dueDate" 
                value={formData.dueDate} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
              <Select name="status" value={formData.status} onChange={handleInputChange}>
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <Select name="priority" value={formData.priority} onChange={handleInputChange}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Assign Lead Member</label>
              <Select name="assignedTeamMemberId" value={formData.assignedTeamMemberId} onChange={handleInputChange}>
                <option value="">Select Team Member</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Associated Services & Categories *</label>
              <div className="grid grid-cols-2 gap-2 border border-gray-200 p-3 rounded-md max-h-36 overflow-y-auto bg-gray-50/50">
                {services.map(service => (
                  <label key={service.id} className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={formData.serviceIds.includes(service.id)}
                      onChange={() => handleServiceToggle(service.id)}
                    />
                    <span className="truncate">{service.name} (${service.basePrice})</span>
                  </label>
                ))}
                {services.length === 0 && (
                  <p className="text-xs text-gray-500 col-span-2 italic">No services configured yet.</p>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Description</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={2}
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Scope of work, deliverables, objectives..."
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Internal Notes</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={2}
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="Confidential notes, client quirks, billing caveats..."
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingProject(null); }}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditModalOpen ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
