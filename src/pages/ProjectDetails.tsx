import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppContext } from '@/store/AppContext';
import { ArrowLeft, Edit2, Calendar, DollarSign, CheckCircle2, Clock, Plus, AlertCircle, Trash2, Archive, FileText } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { calculateProjectFinancials } from '@/lib/financials';
import { PaymentMethod, ProjectStatus, Priority } from '@/types';

export function ProjectDetails() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { projects, clients, services, tasks, payments, updateProject, deleteProject, archiveProject, addPayment, updateTask, addTask } = useAppContext();

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Edit Project Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    clientId: '',
    description: '',
    serviceIds: [] as string[],
    startDate: '',
    dueDate: '',
    totalAmount: 0,
    status: 'Planned' as ProjectStatus,
    priority: 'Medium' as Priority,
    notes: ''
  });

  // Quick Add Task Modal
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [taskPriority, setTaskPriority] = useState<Priority>('Medium');

  const project = projects.find(p => p.id === projectId);
  const client = useMemo(() => clients.find(c => c.id === project?.clientId), [clients, project?.clientId]);
  const projectServices = useMemo(() => services.filter(s => project?.serviceIds?.includes(s.id)), [services, project?.serviceIds]);
  const projectTasks = useMemo(() => tasks.filter(t => t.projectId === projectId), [tasks, projectId]);

  const projectPayments = useMemo(() => {
    return payments
      .filter(p => p.projectId === projectId)
      .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }, [payments, projectId]);

  const financials = useMemo(() => {
    if (!project) return { totalAmount: 0, totalReceived: 0, remainingBalance: 0, paymentCount: 0, paymentPercentage: 0 };
    return calculateProjectFinancials(project, payments);
  }, [project, payments]);

  if (!project) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-gray-700">Project not found</h2>
        <Button onClick={() => navigate('/projects')}>Back to Projects</Button>
      </div>
    );
  }

  const completedTasks = projectTasks.filter(t => t.status === 'Completed').length;
  const taskProgress = projectTasks.length > 0 ? Math.round((completedTasks / projectTasks.length) * 100) : 0;

  const openEditModal = () => {
    setEditFormData({
      name: project.name,
      clientId: project.clientId,
      description: project.description || '',
      serviceIds: project.serviceIds || [],
      startDate: (project.startDate || new Date().toISOString()).split('T')[0],
      dueDate: (project.dueDate || project.deadline || '').split('T')[0],
      totalAmount: Number(project.totalAmount) || 0,
      status: (project.status === 'Planning' ? 'Planned' : project.status) as ProjectStatus,
      priority: project.priority || 'Medium',
      notes: project.notes || ''
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editFormData.dueDate && editFormData.dueDate < editFormData.startDate) {
      alert("Due date cannot be earlier than start date.");
      return;
    }
    if (editFormData.totalAmount < 0) {
      alert("Total amount cannot be negative.");
      return;
    }

    await updateProject(project.id, {
      name: editFormData.name,
      clientId: editFormData.clientId,
      description: editFormData.description,
      serviceIds: editFormData.serviceIds,
      startDate: editFormData.startDate,
      dueDate: editFormData.dueDate,
      totalAmount: editFormData.totalAmount,
      status: editFormData.status,
      priority: editFormData.priority,
      notes: editFormData.notes
    });
    setIsEditModalOpen(false);
  };

  const handleServiceToggle = (serviceId: string) => {
    setEditFormData(prev => {
      const isSelected = prev.serviceIds.includes(serviceId);
      return {
        ...prev,
        serviceIds: isSelected ? prev.serviceIds.filter(id => id !== serviceId) : [...prev.serviceIds, serviceId]
      };
    });
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to permanently delete "${project.name}"? This cannot be undone.`)) {
      await deleteProject(project.id);
      navigate('/projects');
    }
  };

  const handleArchive = async () => {
    if (confirm(`Are you sure you want to archive / cancel "${project.name}"?`)) {
      await archiveProject(project.id);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);

    const amountNum = parseFloat(paymentAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setPaymentError('Payment amount must be greater than $0.');
      return;
    }

    const result = await addPayment({
      clientId: project.clientId,
      projectId: project.id,
      amount: amountNum,
      paymentDate,
      paymentMethod,
      referenceNumber: referenceNumber || undefined,
      notes: paymentNotes || undefined,
      createdBy: 'usr_admin_001',
    });

    if (!result.success) {
      setPaymentError(result.error || 'Failed to record payment.');
      return;
    }

    setIsPaymentModalOpen(false);
    setPaymentAmount('');
    setReferenceNumber('');
    setPaymentNotes('');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    await addTask({
      title: taskTitle.trim(),
      description: '',
      projectId: project.id,
      clientId: project.clientId,
      assignedUserId: '',
      startDate: new Date().toISOString().split('T')[0],
      dueDate: taskDueDate,
      priority: taskPriority,
      status: 'Pending'
    });

    setIsAddTaskModalOpen(false);
    setTaskTitle('');
  };

  const isTaskOverdue = (taskDueDateStr: string, status: string) => {
    if (status === 'Completed') return false;
    if (!taskDueDateStr) return false;
    const due = new Date(taskDueDateStr);
    due.setHours(23, 59, 59, 999);
    return due < new Date();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-2">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/projects')}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
            title="Back to Projects"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
              <Badge variant={
                project.status === 'Completed' ? 'success' : 
                project.status === 'In Progress' ? 'info' : 
                project.status === 'Cancelled' ? 'danger' : 
                project.status === 'On Hold' ? 'warning' : 'default'
              }>
                {project.status === 'Planning' ? 'Planned' : project.status}
              </Badge>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              Client: <span className="font-semibold text-gray-700">{client?.name || 'Unknown'}</span> 
              {client?.businessName ? ` (${client.businessName})` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={openEditModal}>
            <Edit2 className="h-4 w-4 mr-1.5" /> Edit Details
          </Button>
          {financials.remainingBalance > 0 && (
            <Button onClick={() => { setPaymentError(null); setIsPaymentModalOpen(true); }} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <DollarSign className="h-4 w-4 mr-1.5" /> Record Payment
            </Button>
          )}
          {project.status !== 'Completed' && (
            <Button 
              onClick={() => {
                if (confirm('Mark this project as completed?')) {
                  updateProject(project.id, { status: 'Completed' });
                }
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4 mr-1.5" /> Mark Completed
            </Button>
          )}
          {project.status !== 'Cancelled' && (
            <Button variant="outline" onClick={handleArchive} className="text-amber-600 hover:bg-amber-50">
              <Archive className="h-4 w-4 mr-1.5" /> Archive
            </Button>
          )}
          <Button variant="outline" onClick={handleDelete} className="text-red-600 hover:bg-red-50 hover:border-red-200">
            <Trash2 className="h-4 w-4 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Project Overview & Scope</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-4">
              <Badge variant={project.priority === 'High' || project.priority === 'Urgent' ? 'danger' : 'default'}>
                {project.priority} Priority
              </Badge>
              {project.assignedTeamMemberId && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md font-medium">
                  Assigned Team ID: {project.assignedTeamMemberId}
                </span>
              )}
            </div>
            
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-1">Description & Scope</p>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{project.description || 'No description provided.'}</p>
            </div>

            {project.notes && (
              <div className="p-3 bg-amber-50/60 border border-amber-200/60 rounded-md">
                <p className="text-xs font-semibold text-amber-900 mb-0.5 flex items-center gap-1">
                  <FileText className="h-3 w-3" /> Internal Notes
                </p>
                <p className="text-xs text-amber-800 whitespace-pre-wrap">{project.notes}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs font-medium text-gray-500">Start Date</p>
                  <p className="text-sm font-semibold text-gray-800">
                    {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-xs font-medium text-gray-500">Due Date</p>
                  <p className="text-sm font-semibold text-gray-800">
                    {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="pt-4 border-t border-gray-100">
              <p className="text-sm font-semibold text-gray-900 mb-2">Included Services ({projectServices.length})</p>
              <div className="flex flex-wrap gap-2">
                {projectServices.map(service => (
                  <span key={service.id} className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-800 border border-blue-100">
                    {service.name} • ${service.basePrice} ({service.category || 'General'})
                  </span>
                ))}
                {projectServices.length === 0 && <span className="text-sm text-gray-500 italic">No services attached to this project.</span>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Financial Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Financial Metrics</CardTitle>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                {financials.paymentPercentage}% Collected
              </span>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Total Project Value</p>
                <p className="text-2xl font-bold text-gray-900">${financials.totalAmount.toLocaleString()}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Amount Received</p>
                  <p className="text-lg font-bold text-emerald-600">${financials.totalReceived.toLocaleString()}</p>
                  <p className="text-xs text-gray-400">{financials.paymentCount} payments</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Remaining Balance</p>
                  <p className={`text-lg font-bold ${financials.remainingBalance > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                    ${financials.remainingBalance.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400">
                    {financials.remainingBalance === 0 ? 'Fully Settled' : 'Unpaid balance'}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-100 rounded-full h-2 mt-2">
                <div 
                  className="bg-emerald-500 h-2 rounded-full transition-all" 
                  style={{ width: `${Math.min(100, financials.paymentPercentage)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Deliverable Progress</CardTitle>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                {taskProgress}%
              </span>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                <span>{completedTasks} completed</span>
                <span>{projectTasks.length} total tasks</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${taskProgress}%` }} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payment History Section */}
        <Card className="md:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Verified Payment Records</CardTitle>
              <p className="text-xs text-gray-500 mt-0.5">Chronological record of actual payments received for this project</p>
            </div>
            {financials.remainingBalance > 0 && (
              <Button size="sm" onClick={() => { setPaymentError(null); setIsPaymentModalOpen(true); }} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Plus className="h-4 w-4 mr-1" /> Record Payment
              </Button>
            )}
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference / Txn #</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projectPayments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-gray-500">
                    No verified payments recorded yet for this project.
                  </TableCell>
                </TableRow>
              ) : (
                projectPayments.map(pay => (
                  <TableRow key={pay.id}>
                    <TableCell>
                      <span className="text-sm font-medium text-gray-900">
                        {new Date(pay.paymentDate).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-bold text-emerald-600">
                        +${pay.amount.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        {pay.paymentMethod}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-mono text-gray-600">{pay.referenceNumber || '—'}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-500">{pay.notes || '—'}</span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        {/* Project Tasks */}
        <Card className="md:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Project Tasks ({projectTasks.length})</CardTitle>
              <p className="text-xs text-gray-500 mt-0.5">Tasks assigned to this project milestone</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setIsAddTaskModalOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Add Task
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate('/tasks')}>
                View All Tasks
              </Button>
            </div>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projectTasks.map(task => {
                const overdue = isTaskOverdue(task.dueDate, task.status);
                return (
                  <TableRow key={task.id}>
                    <TableCell>
                      <p className="font-medium text-gray-900">{task.title}</p>
                      {task.description && <p className="text-xs text-gray-500">{task.description}</p>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={task.priority === 'High' || task.priority === 'Urgent' ? 'danger' : task.priority === 'Medium' ? 'warning' : 'default'}>
                        {task.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs ${overdue ? 'font-bold text-red-600' : 'text-gray-600'}`}>
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                        {overdue && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">
                            Overdue
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        task.status === 'Completed' ? 'success' : 
                        task.status === 'In Progress' ? 'info' : 'default'
                      }>
                        {task.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {task.status !== 'Completed' ? (
                        <button 
                          onClick={() => updateTask(task.id, { status: 'Completed' })}
                          className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 transition-colors"
                        >
                          Mark Done
                        </button>
                      ) : (
                        <button 
                          onClick={() => updateTask(task.id, { status: 'Pending' })}
                          className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100"
                        >
                          Reopen
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {projectTasks.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-gray-500 text-sm">
                    No tasks found for this project.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* In-Place Edit Project Modal */}
      <Modal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        title="Edit Project Details"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
              <Input 
                required 
                value={editFormData.name} 
                onChange={e => setEditFormData(prev => ({ ...prev, name: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client Association *</label>
              <Select 
                required 
                value={editFormData.clientId} 
                onChange={e => setEditFormData(prev => ({ ...prev, clientId: e.target.value }))}
              >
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
                value={editFormData.totalAmount} 
                onChange={e => setEditFormData(prev => ({ ...prev, totalAmount: Math.max(0, Number(e.target.value) || 0) }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
              <Input 
                required 
                type="date" 
                value={editFormData.startDate} 
                onChange={e => setEditFormData(prev => ({ ...prev, startDate: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
              <Input 
                required 
                type="date" 
                value={editFormData.dueDate} 
                onChange={e => setEditFormData(prev => ({ ...prev, dueDate: e.target.value }))} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <Select 
                value={editFormData.status} 
                onChange={e => setEditFormData(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
              >
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <Select 
                value={editFormData.priority} 
                onChange={e => setEditFormData(prev => ({ ...prev, priority: e.target.value as Priority }))}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Associated Services</label>
              <div className="grid grid-cols-2 gap-2 border border-gray-200 p-3 rounded-md max-h-36 overflow-y-auto bg-gray-50/50">
                {services.map(service => (
                  <label key={service.id} className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      checked={editFormData.serviceIds.includes(service.id)}
                      onChange={() => handleServiceToggle(service.id)}
                    />
                    <span className="truncate">{service.name} (${service.basePrice})</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description & Scope</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={2}
                value={editFormData.description}
                onChange={e => setEditFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Internal Notes</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={2}
                value={editFormData.notes}
                onChange={e => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} title="Record Project Payment">
        <form onSubmit={handleRecordPayment} className="space-y-4">
          {paymentError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{paymentError}</span>
            </div>
          )}

          <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-lg text-xs space-y-1">
            <div className="flex justify-between text-gray-700">
              <span>Project Contract Total:</span>
              <span className="font-semibold">${financials.totalAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span>Already Received:</span>
              <span className="font-semibold text-emerald-600">${financials.totalReceived.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-blue-900 font-bold border-t border-blue-200 pt-1">
              <span>Outstanding Balance:</span>
              <span className="text-amber-700">${financials.remainingBalance.toLocaleString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($) *</label>
              <Input 
                type="number"
                step="0.01"
                min="1"
                max={financials.remainingBalance}
                required
                placeholder={`Max: $${financials.remainingBalance.toLocaleString()}`}
                value={paymentAmount}
                onChange={e => setPaymentAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
              <Input 
                type="date"
                required
                value={paymentDate}
                onChange={e => setPaymentDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
              <Select 
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Easypaisa">Easypaisa</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reference / Txn #</label>
              <Input 
                placeholder="e.g. TXN-12345"
                value={referenceNumber}
                onChange={e => setReferenceNumber(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Notes</label>
            <Input 
              placeholder="e.g. Milestone 2 installment"
              value={paymentNotes}
              onChange={e => setPaymentNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsPaymentModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Task Modal */}
      <Modal isOpen={isAddTaskModalOpen} onClose={() => setIsAddTaskModalOpen(false)} title="Add Task to Project">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Task Title *</label>
            <Input 
              required
              placeholder="e.g. Prepare initial brand moodboard"
              value={taskTitle}
              onChange={e => setTaskTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
              <Input 
                type="date"
                required
                value={taskDueDate}
                onChange={e => setTaskDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <Select 
                value={taskPriority} 
                onChange={e => setTaskPriority(e.target.value as Priority)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsAddTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
