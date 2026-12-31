import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Plus, Search, Edit2, Trash2, CheckCircle2, Clock, AlertTriangle, Building2, Briefcase } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAppContext } from '@/store/AppContext';
import { Modal } from '@/components/ui/Modal';
import { Task, TaskStatus, Priority } from '@/types';
import { isTaskOverdue, countOverdueTasks } from '@/lib/tasks';

export function Tasks() {
  const { tasks, projects, clients, users, addTask, updateTask, deleteTask } = useAppContext();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [clientFilter, setClientFilter] = useState<string>('All');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectId: '',
    clientId: '',
    assignedUserId: '',
    startDate: new Date().toISOString().split('T')[0],
    dueDate: new Date().toISOString().split('T')[0],
    status: 'Pending' as TaskStatus,
    priority: 'Medium' as Priority
  });

  const overdueCount = useMemo(() => countOverdueTasks(tasks), [tasks]);
  const completedCount = useMemo(() => tasks.filter(t => t.status === 'Completed').length, [tasks]);
  const pendingCount = useMemo(() => tasks.filter(t => t.status === 'Pending' || t.status === 'In Progress').length, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const project = projects.find(p => p.id === task.projectId);
      const client = clients.find(c => c.id === (task.clientId || project?.clientId));
      
      const matchesSearch = 
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (project && project.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client && client.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client && client.businessName && client.businessName.toLowerCase().includes(searchTerm.toLowerCase()));

      let matchesStatus = true;
      if (statusFilter === 'Overdue') {
        matchesStatus = isTaskOverdue(task);
      } else if (statusFilter !== 'All') {
        matchesStatus = task.status === statusFilter;
      }

      const matchesPriority = priorityFilter === 'All' || task.priority === priorityFilter;
      const matchesProject = projectFilter === 'All' || task.projectId === projectFilter;
      const matchesClient = clientFilter === 'All' || (task.clientId === clientFilter || project?.clientId === clientFilter);
      
      return matchesSearch && matchesStatus && matchesPriority && matchesProject && matchesClient;
    });
  }, [tasks, projects, clients, searchTerm, statusFilter, priorityFilter, projectFilter, clientFilter]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      if (name === 'projectId') {
        const project = projects.find(p => p.id === value);
        if (project) {
          updated.clientId = project.clientId;
        }
      }
      return updated;
    });
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert("Task title is required.");
      return;
    }
    if (!formData.projectId) {
      alert("Please select a related project.");
      return;
    }
    if (formData.startDate && formData.dueDate && formData.dueDate < formData.startDate) {
      alert("Due date cannot be earlier than start date.");
      return;
    }

    await addTask({
      title: formData.title.trim(),
      description: formData.description.trim(),
      projectId: formData.projectId,
      clientId: formData.clientId || '',
      assignedUserId: formData.assignedUserId || '',
      startDate: formData.startDate,
      dueDate: formData.dueDate,
      status: formData.status,
      priority: formData.priority
    });
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTask) {
      if (!formData.title.trim()) {
        alert("Task title is required.");
        return;
      }
      if (!formData.projectId) {
        alert("Please select a related project.");
        return;
      }
      if (formData.startDate && formData.dueDate && formData.dueDate < formData.startDate) {
        alert("Due date cannot be earlier than start date.");
        return;
      }

      await updateTask(editingTask.id, {
        title: formData.title.trim(),
        description: formData.description.trim(),
        projectId: formData.projectId,
        clientId: formData.clientId || '',
        assignedUserId: formData.assignedUserId || '',
        startDate: formData.startDate,
        dueDate: formData.dueDate,
        status: formData.status,
        priority: formData.priority
      });
      setIsEditModalOpen(false);
      setEditingTask(null);
      resetForm();
    }
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      projectId: task.projectId,
      clientId: task.clientId || '',
      assignedUserId: task.assignedUserId || '',
      startDate: task.startDate ? task.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
      dueDate: (task.dueDate || new Date().toISOString()).split('T')[0],
      status: task.status,
      priority: task.priority || 'Medium'
    });
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to permanently delete task "${title}"?`)) {
      await deleteTask(id);
    }
  };

  const handleToggleStatus = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    await updateTask(task.id, { status: nextStatus });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      projectId: projects[0]?.id || '',
      clientId: projects[0]?.clientId || '',
      assignedUserId: '',
      startDate: new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
      status: 'Pending',
      priority: 'Medium'
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Tasks & Deliverables" 
        description="Track project tasks, assignees, deadlines, and overdue commitments."
        action={
          <Button onClick={() => { resetForm(); setIsAddModalOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
        }
      />

      {/* Quick Summary Filters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button 
          onClick={() => setStatusFilter('All')} 
          className={`p-3 rounded-lg border text-left transition-all ${statusFilter === 'All' ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
        >
          <p className="text-xs font-medium text-gray-500">Total Tasks</p>
          <p className="text-xl font-bold text-gray-900 mt-0.5">{tasks.length}</p>
        </button>
        <button 
          onClick={() => setStatusFilter('Pending')} 
          className={`p-3 rounded-lg border text-left transition-all ${statusFilter === 'Pending' ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
        >
          <p className="text-xs font-medium text-gray-500">Pending / In Progress</p>
          <p className="text-xl font-bold text-blue-600 mt-0.5">{pendingCount}</p>
        </button>
        <button 
          onClick={() => setStatusFilter('Overdue')} 
          className={`p-3 rounded-lg border text-left transition-all ${statusFilter === 'Overdue' ? 'border-red-500 bg-red-50/50 ring-1 ring-red-500' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-gray-500">Overdue Tasks</p>
            {overdueCount > 0 && <AlertTriangle className="h-3.5 w-3.5 text-red-500" />}
          </div>
          <p className="text-xl font-bold text-red-600 mt-0.5">{overdueCount}</p>
        </button>
        <button 
          onClick={() => setStatusFilter('Completed')} 
          className={`p-3 rounded-lg border text-left transition-all ${statusFilter === 'Completed' ? 'border-emerald-500 bg-emerald-50/50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
        >
          <p className="text-xs font-medium text-gray-500">Completed</p>
          <p className="text-xl font-bold text-emerald-600 mt-0.5">{completedCount}</p>
        </button>
      </div>

      <Card>
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="w-full sm:w-72">
            <Input 
              placeholder="Search tasks, projects, clients..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue Only</option>
            </Select>
          </div>
          <div className="w-full sm:w-36">
            <Select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </div>
          <div className="w-full sm:w-44">
            <Select value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
              <option value="All">All Projects</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
          <div className="w-full sm:w-44">
            <Select value={clientFilter} onChange={e => setClientFilter(e.target.value)}>
              <option value="All">All Clients</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          {(searchTerm || statusFilter !== 'All' || priorityFilter !== 'All' || projectFilter !== 'All' || clientFilter !== 'All') && (
            <Button variant="ghost" onClick={() => { setSearchTerm(''); setStatusFilter('All'); setPriorityFilter('All'); setProjectFilter('All'); setClientFilter('All'); }}>
              Clear Filters
            </Button>
          )}
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">Done</TableHead>
              <TableHead>Task Title & Description</TableHead>
              <TableHead>Project & Client</TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTasks.map((task) => {
              const project = projects.find(p => p.id === task.projectId);
              const client = clients.find(c => c.id === (task.clientId || project?.clientId));
              const user = users.find(u => u.id === task.assignedUserId);
              const overdue = isTaskOverdue(task);

              return (
                <TableRow key={task.id} className={`hover:bg-gray-50/50 ${overdue ? 'bg-red-50/20' : ''}`}>
                  <TableCell>
                    <button 
                      onClick={() => handleToggleStatus(task)} 
                      className={`p-1 rounded-full transition-colors ${task.status === 'Completed' ? 'text-emerald-600 hover:text-emerald-700' : 'text-gray-300 hover:text-gray-400'}`}
                      title={task.status === 'Completed' ? 'Mark incomplete' : 'Mark complete'}
                    >
                      <CheckCircle2 className="h-5 w-5" />
                    </button>
                  </TableCell>
                  <TableCell>
                    <p className={`font-medium ${task.status === 'Completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-xs text-gray-500 line-clamp-1 max-w-[260px]">{task.description}</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-gray-800 flex items-center gap-1">
                        <Briefcase className="h-3 w-3 text-gray-400" />
                        {project?.name || 'Unassigned Project'}
                      </span>
                      {client && (
                        <span className="text-[11px] text-gray-500 flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-gray-400" />
                          {client.name} {client.businessName ? `(${client.businessName})` : ''}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <div className="h-5 w-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-[10px] font-bold">
                        {user?.name?.charAt(0) || '?'}
                      </div>
                      <span className="text-xs text-gray-700">{user?.name || 'Unassigned'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs ${overdue ? 'font-bold text-red-600' : 'text-gray-600'}`}>
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No date'}
                      </span>
                      {overdue && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-red-100 text-red-700">
                          Overdue
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      task.priority === 'High' || task.priority === 'Urgent' ? 'danger' : 
                      task.priority === 'Medium' ? 'warning' : 'default'
                    }>
                      {task.priority || 'Medium'}
                    </Badge>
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
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => openEditModal(task)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                        title="Edit Task"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(task.id, task.title)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        title="Delete Task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredTasks.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-gray-500 text-sm">
                  No tasks found matching criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add / Edit Task Modal */}
      <Modal 
        isOpen={isAddModalOpen || isEditModalOpen} 
        onClose={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingTask(null); }} 
        title={isEditModalOpen ? "Edit Task Details" : "Create New Task"}
      >
        <form onSubmit={isEditModalOpen ? handleEditSubmit : handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Task Title *</label>
              <Input 
                required 
                placeholder="e.g. Set up Facebook Pixel and Conversion API" 
                name="title" 
                value={formData.title} 
                onChange={handleInputChange} 
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Related Project *</label>
              <Select required name="projectId" value={formData.projectId} onChange={handleInputChange}>
                <option value="">Select a Project</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
              <Select name="assignedUserId" value={formData.assignedUserId} onChange={handleInputChange}>
                <option value="">Unassigned</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                ))}
              </Select>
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
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Description & Notes</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={3}
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Technical specifications, requirements, link to assets..."
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingTask(null); }}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditModalOpen ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
