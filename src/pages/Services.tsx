import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Plus, Search, Edit2, Trash2, Power, Briefcase } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useAppContext } from '@/store/AppContext';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Service } from '@/types';

export function Services() {
  const { services, projects, addService, updateService, deleteService, toggleServiceActive } = useAppContext();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    basePrice: 0,
    category: 'Digital Marketing',
    billingType: 'One-time' as 'One-time' | 'Recurring' | 'Hourly',
    isActive: true
  });

  const categories = useMemo(() => {
    const cats = new Set(services.map(s => s.category).filter(Boolean));
    return Array.from(cats);
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter(service => {
      const matchesSearch = 
        service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (service.description && service.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (service.category && service.category.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesCategory = categoryFilter === 'All' || service.category === categoryFilter;
      
      const isAct = service.isActive ?? (service.status === 'Active');
      const matchesStatus = 
        statusFilter === 'All' || 
        (statusFilter === 'Active' && isAct) ||
        (statusFilter === 'Inactive' && !isAct);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [services, searchTerm, categoryFilter, statusFilter]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: name === 'basePrice' ? Math.max(0, Number(value) || 0) : value }));
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert("Service name is required.");
      return;
    }
    if (formData.basePrice < 0) {
      alert("Base price / rate cannot be negative.");
      return;
    }
    
    await addService({
      name: formData.name.trim(),
      description: formData.description.trim(),
      basePrice: formData.basePrice,
      price: formData.basePrice,
      category: formData.category,
      billingType: formData.billingType,
      isActive: formData.isActive,
      status: formData.isActive ? 'Active' : 'Inactive'
    });
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingService) {
      if (!formData.name.trim()) {
        alert("Service name is required.");
        return;
      }
      if (formData.basePrice < 0) {
        alert("Base price / rate cannot be negative.");
        return;
      }

      await updateService(editingService.id, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        basePrice: formData.basePrice,
        price: formData.basePrice,
        category: formData.category,
        billingType: formData.billingType,
        isActive: formData.isActive,
        status: formData.isActive ? 'Active' : 'Inactive'
      });
      setIsEditModalOpen(false);
      setEditingService(null);
      resetForm();
    }
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      description: service.description || '',
      basePrice: service.basePrice ?? service.price ?? 0,
      category: service.category || 'Digital Marketing',
      billingType: service.billingType || 'One-time',
      isActive: service.isActive ?? (service.status === 'Active')
    });
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    const linkedProjects = projects.filter(p => p.serviceIds?.includes(id));
    const confirmMsg = linkedProjects.length > 0
      ? `"${name}" is currently used in ${linkedProjects.length} project(s). Deleting it will remove this service from offerings. Proceed?`
      : `Are you sure you want to permanently delete service "${name}"?`;

    if (confirm(confirmMsg)) {
      await deleteService(id);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      basePrice: 0,
      category: 'Digital Marketing',
      billingType: 'One-time',
      isActive: true
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Services Catalog" 
        description="Configure agency services, default rates, and billing structures available for client proposals."
        action={
          <Button onClick={() => { resetForm(); setIsAddModalOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Service
          </Button>
        }
      />

      <Card>
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4 flex-wrap">
          <div className="w-full sm:w-80">
            <Input 
              placeholder="Search services by name, category..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {categories.map(c => <option key={c as string} value={c as string}>{c as string}</option>)}
            </Select>
          </div>
          <div className="w-full sm:w-40">
            <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </Select>
          </div>
          {(searchTerm || categoryFilter !== 'All' || statusFilter !== 'All') && (
            <Button variant="ghost" onClick={() => { setSearchTerm(''); setCategoryFilter('All'); setStatusFilter('All'); }}>
              Clear Filters
            </Button>
          )}
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service Name & Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Default Rate / Price</TableHead>
              <TableHead>Billing Model</TableHead>
              <TableHead>Connected Projects</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[120px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredServices.map((service) => {
              const isAct = service.isActive ?? (service.status === 'Active');
              const linkedCount = projects.filter(p => p.serviceIds?.includes(service.id)).length;

              return (
                <TableRow key={service.id} className="hover:bg-gray-50/50">
                  <TableCell>
                    <p className="font-semibold text-gray-900">{service.name}</p>
                    <p className="text-xs text-gray-500 line-clamp-1 max-w-[320px]">{service.description || 'No description provided'}</p>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-medium text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                      {service.category || 'General'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs font-bold text-gray-900">
                      ${(service.basePrice ?? service.price ?? 0).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-gray-600 font-medium">
                      {service.billingType || 'One-time'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-gray-500 inline-flex items-center gap-1">
                      <Briefcase className="h-3 w-3 text-gray-400" />
                      {linkedCount} project{linkedCount === 1 ? '' : 's'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={isAct ? 'success' : 'default'}>
                      {isAct ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => toggleServiceActive(service.id)}
                        className={`p-1.5 rounded-md transition-colors ${
                          isAct ? 'text-emerald-600 hover:bg-emerald-50' : 'text-gray-400 hover:bg-gray-100'
                        }`}
                        title={isAct ? 'Deactivate Service' : 'Activate Service'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => openEditModal(service)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50 transition-colors"
                        title="Edit Service"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(service.id, service.name)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        title="Delete Service"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredServices.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-gray-500 text-sm">
                  No services found matching the criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add / Edit Service Modal */}
      <Modal 
        isOpen={isAddModalOpen || isEditModalOpen} 
        onClose={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingService(null); }} 
        title={isEditModalOpen ? "Edit Service" : "Add New Service"}
      >
        <form onSubmit={isEditModalOpen ? handleEditSubmit : handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Service Name *</label>
              <Input 
                required 
                placeholder="e.g. Meta & Google Ad Campaign Management" 
                name="name" 
                value={formData.name} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Default Rate / Base Price ($) *</label>
              <Input 
                required 
                type="number" 
                min="0"
                step="1"
                placeholder="0" 
                name="basePrice" 
                value={formData.basePrice} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <Input 
                placeholder="e.g. SEO, Paid Ads, Web Dev" 
                name="category" 
                value={formData.category} 
                onChange={handleInputChange} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Billing Model</label>
              <Select name="billingType" value={formData.billingType} onChange={handleInputChange}>
                <option value="One-time">One-time Fixed</option>
                <option value="Recurring">Recurring Monthly</option>
                <option value="Hourly">Hourly Rate</option>
              </Select>
            </div>
            <div className="flex items-center pt-6">
              <label className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  name="isActive" 
                  checked={formData.isActive} 
                  onChange={handleInputChange} 
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <span className="font-medium">Active (Available for Projects)</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Service Description</label>
              <textarea 
                className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                rows={3}
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Scope, deliverables, timeline expectations..."
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); resetForm(); setEditingService(null); }}>
              Cancel
            </Button>
            <Button type="submit">
              {isEditModalOpen ? 'Save Changes' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
