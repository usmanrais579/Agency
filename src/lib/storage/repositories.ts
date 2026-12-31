/**
 * Storage Repositories
 * Provides clean CRUD, search, and filtering abstractions over local persistent storage.
 * Easily replaceable with a real backend adapter in the future.
 */

import { 
  Client, 
  Project, 
  Service, 
  ProjectService,
  Task, 
  Payment, 
  Invoice, 
  User, 
  FileAsset, 
  ActivityLog, 
  FollowUp, 
  AgencySettings 
} from '../../types';
import { STORAGE_KEYS } from './keys';
import { LocalStorageAdapter } from './localStorageAdapter';
import { mockClients, mockProjects, mockServices, mockTasks, mockPayments, mockInvoices, mockUsers, mockActivityLogs } from '../../data/mockData';

export const DEFAULT_AGENCY_SETTINGS: AgencySettings = {
  agencyName: 'AgencyPro Digital Marketing',
  email: 'contact@agencypro.com',
  phone: '+1 (555) 019-2834',
  address: 'Suite 400, Innovation Tower, Tech District',
  website: 'https://agencypro.marketing',
  currency: 'USD ($)',
  currencySymbol: '$',
  currencyCode: 'USD',
  taxRate: 5.0,
  invoicePrefix: 'INV-2026-',
  bankDetails: 'Bank of America\nRouting: 123456789\nAccount: 9876543210\nSWIFT: BOFAUS3N',
};

// Safe numerical helper
export function safeNumber(val: any, fallback = 0): number {
  const parsed = Number(val);
  return isNaN(parsed) || !isFinite(parsed) ? fallback : parsed;
}

// Generate unique local ID
export function generateLocalId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

// ==========================================
// 1. CLIENTS REPOSITORY
// ==========================================
export const clientsStorage = {
  getAll(): Client[] {
    return LocalStorageAdapter.getItem<Client[]>(STORAGE_KEYS.CLIENTS, mockClients);
  },

  getById(id: string): Client | undefined {
    return this.getAll().find(c => c.id === id);
  },

  create(clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'> & { arrivalDate?: string }): Client {
    const list = this.getAll();
    const now = new Date().toISOString();
    const newClient: Client = {
      ...clientData,
      id: generateLocalId('client'),
      name: clientData.name || 'New Client',
      businessName: clientData.businessName || '',
      phone: clientData.phone || '',
      whatsapp: clientData.whatsapp || '',
      email: clientData.email || '',
      address: clientData.address || '',
      registrationDate: clientData.arrivalDate || clientData.registrationDate || now.split('T')[0],
      arrivalDate: clientData.arrivalDate || clientData.registrationDate || now.split('T')[0],
      source: clientData.source || 'Direct',
      status: clientData.status || 'Lead',
      notes: clientData.notes || '',
      advanceAmount: safeNumber(clientData.advanceAmount, 0),
      totalAmount: safeNumber(clientData.totalAmount, 0),
      remainingBalance: safeNumber(clientData.remainingBalance, 0),
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newClient, ...list];
    LocalStorageAdapter.setItem(STORAGE_KEYS.CLIENTS, updated);
    return newClient;
  },

  update(id: string, updates: Partial<Client>): Client | null {
    const list = this.getAll();
    const index = list.findIndex(c => c.id === id);
    if (index === -1) return null;

    const existing = list[index];
    const updatedClient: Client = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updatedClient;
    LocalStorageAdapter.setItem(STORAGE_KEYS.CLIENTS, list);
    return updatedClient;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const filtered = list.filter(c => c.id !== id);
    if (filtered.length === list.length) return false;
    LocalStorageAdapter.setItem(STORAGE_KEYS.CLIENTS, filtered);
    return true;
  },

  search(query: string, status?: string): Client[] {
    const q = query.toLowerCase().trim();
    return this.getAll().filter(c => {
      const matchesQuery = 
        !q || 
        c.name.toLowerCase().includes(q) || 
        c.businessName.toLowerCase().includes(q) || 
        c.email.toLowerCase().includes(q) || 
        c.phone.includes(q);
      const matchesStatus = !status || status === 'All' || c.status === status;
      return matchesQuery && matchesStatus;
    });
  },

  saveAll(clients: Client[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.CLIENTS, clients);
  }
};

// ==========================================
// 2. PROJECTS REPOSITORY
// ==========================================
export const projectsStorage = {
  getAll(): Project[] {
    return LocalStorageAdapter.getItem<Project[]>(STORAGE_KEYS.PROJECTS, mockProjects);
  },

  getById(id: string): Project | undefined {
    return this.getAll().find(p => p.id === id);
  },

  getByClientId(clientId: string): Project[] {
    return this.getAll().filter(p => p.clientId === clientId);
  },

  create(projectData: Omit<Project, 'id' | 'createdAt'>): Project {
    const list = this.getAll();
    const now = new Date().toISOString();
    
    const totalAmount = safeNumber(projectData.totalAmount ?? (projectData as any).projectValue ?? (projectData as any).value, 0);
    const amountReceived = safeNumber(projectData.amountReceived ?? projectData.advance, 0);
    const remainingBalance = Math.max(0, totalAmount - amountReceived);

    const newProject: Project = {
      ...projectData,
      id: generateLocalId('proj'),
      totalAmount,
      amountReceived,
      advance: amountReceived,
      remainingBalance,
      dueDate: projectData.deadline || projectData.dueDate || now.split('T')[0],
      deadline: projectData.deadline || projectData.dueDate || now.split('T')[0],
      createdAt: now,
    };

    const updated = [newProject, ...list];
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECTS, updated);

    // Save project_services mapping automatically if services were passed
    if (projectData.serviceIds && projectData.serviceIds.length > 0) {
      projectServicesStorage.setForProject(newProject.id, projectData.serviceIds, newProject.clientId);
    }

    return newProject;
  },

  update(id: string, updates: Partial<Project>): Project | null {
    const list = this.getAll();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) return null;

    const existing = list[index];
    const totalAmount = updates.totalAmount !== undefined 
      ? safeNumber(updates.totalAmount, 0) 
      : (updates as any).projectValue !== undefined 
        ? safeNumber((updates as any).projectValue, 0)
        : (updates as any).value !== undefined
          ? safeNumber((updates as any).value, 0)
          : existing.totalAmount;
    const amountReceived = updates.amountReceived !== undefined ? safeNumber(updates.amountReceived, 0) : existing.amountReceived;
    const remainingBalance = Math.max(0, totalAmount - amountReceived);

    const updatedProject: Project = {
      ...existing,
      ...updates,
      totalAmount,
      amountReceived,
      remainingBalance,
      deadline: updates.deadline || updates.dueDate || existing.deadline || existing.dueDate,
    };

    list[index] = updatedProject;
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECTS, list);

    if (updates.serviceIds) {
      projectServicesStorage.setForProject(id, updates.serviceIds, updatedProject.clientId);
    }

    return updatedProject;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const filtered = list.filter(p => p.id !== id);
    if (filtered.length === list.length) return false;
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECTS, filtered);
    projectServicesStorage.deleteForProject(id);
    return true;
  },

  search(query: string, status?: string): Project[] {
    const q = query.toLowerCase().trim();
    return this.getAll().filter(p => {
      const matchesQuery = !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      const matchesStatus = !status || status === 'All' || p.status === status;
      return matchesQuery && matchesStatus;
    });
  },

  saveAll(projects: Project[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECTS, projects);
  }
};

// ==========================================
// 3. SERVICES REPOSITORY
// ==========================================
export const servicesStorage = {
  getAll(): Service[] {
    return LocalStorageAdapter.getItem<Service[]>(STORAGE_KEYS.SERVICES, mockServices);
  },

  getById(id: string): Service | undefined {
    return this.getAll().find(s => s.id === id);
  },

  create(serviceData: Omit<Service, 'id'>): Service {
    const list = this.getAll();
    const newService: Service = {
      ...serviceData,
      id: generateLocalId('srv'),
      basePrice: safeNumber(serviceData.price ?? serviceData.basePrice, 0),
      price: safeNumber(serviceData.price ?? serviceData.basePrice, 0),
      isActive: serviceData.isActive ?? (serviceData.status === 'Active' || true),
      status: serviceData.status || (serviceData.isActive ? 'Active' : 'Inactive'),
    };

    const updated = [...list, newService];
    LocalStorageAdapter.setItem(STORAGE_KEYS.SERVICES, updated);
    return newService;
  },

  update(id: string, updates: Partial<Service>): Service | null {
    const list = this.getAll();
    const index = list.findIndex(s => s.id === id);
    if (index === -1) return null;

    const existing = list[index];
    const basePrice = updates.price !== undefined ? safeNumber(updates.price, 0) : (updates.basePrice !== undefined ? safeNumber(updates.basePrice, 0) : existing.basePrice);

    const updatedService: Service = {
      ...existing,
      ...updates,
      basePrice,
      price: basePrice,
      isActive: updates.isActive !== undefined ? updates.isActive : (updates.status ? updates.status === 'Active' : existing.isActive),
    };

    list[index] = updatedService;
    LocalStorageAdapter.setItem(STORAGE_KEYS.SERVICES, list);
    return updatedService;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const filtered = list.filter(s => s.id !== id);
    if (filtered.length === list.length) return false;
    LocalStorageAdapter.setItem(STORAGE_KEYS.SERVICES, filtered);
    return true;
  },

  saveAll(services: Service[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.SERVICES, services);
  }
};

// ==========================================
// 4. PROJECT SERVICES (Junction Storage)
// ==========================================
export const projectServicesStorage = {
  getAll(): ProjectService[] {
    const initial: ProjectService[] = [
      { id: 'ps1', projectId: 'p1', serviceId: 's1', createdAt: new Date().toISOString() },
      { id: 'ps2', projectId: 'p1', serviceId: 's3', createdAt: new Date().toISOString() },
      { id: 'ps3', projectId: 'p2', serviceId: 's2', createdAt: new Date().toISOString() },
    ];
    return LocalStorageAdapter.getItem<ProjectService[]>(STORAGE_KEYS.PROJECT_SERVICES, initial);
  },

  getByProjectId(projectId: string): ProjectService[] {
    return this.getAll().filter(ps => ps.projectId === projectId);
  },

  setForProject(projectId: string, serviceIds: string[], clientId?: string): ProjectService[] {
    const all = this.getAll().filter(ps => ps.projectId !== projectId);
    const newItems: ProjectService[] = serviceIds.map(sId => ({
      id: generateLocalId('ps'),
      projectId,
      serviceId: sId,
      clientId,
      createdAt: new Date().toISOString(),
    }));

    const updated = [...all, ...newItems];
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECT_SERVICES, updated);
    return newItems;
  },

  deleteForProject(projectId: string): void {
    const all = this.getAll().filter(ps => ps.projectId !== projectId);
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECT_SERVICES, all);
  },

  saveAll(items: ProjectService[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECT_SERVICES, items);
  }
};

// ==========================================
// 5. TASKS REPOSITORY
// ==========================================
export const tasksStorage = {
  getAll(): Task[] {
    return LocalStorageAdapter.getItem<Task[]>(STORAGE_KEYS.TASKS, mockTasks);
  },

  getById(id: string): Task | undefined {
    return this.getAll().find(t => t.id === id);
  },

  getByProjectId(projectId: string): Task[] {
    return this.getAll().filter(t => t.projectId === projectId);
  },

  getByClientId(clientId: string): Task[] {
    return this.getAll().filter(t => t.clientId === clientId);
  },

  create(taskData: Omit<Task, 'id' | 'createdAt'>): Task {
    const list = this.getAll();
    const newTask: Task = {
      ...taskData,
      id: generateLocalId('task'),
      createdAt: new Date().toISOString(),
    };

    const updated = [newTask, ...list];
    LocalStorageAdapter.setItem(STORAGE_KEYS.TASKS, updated);
    return newTask;
  },

  update(id: string, updates: Partial<Task>): Task | null {
    const list = this.getAll();
    const index = list.findIndex(t => t.id === id);
    if (index === -1) return null;

    const updatedTask: Task = {
      ...list[index],
      ...updates,
    };

    list[index] = updatedTask;
    LocalStorageAdapter.setItem(STORAGE_KEYS.TASKS, list);
    return updatedTask;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const filtered = list.filter(t => t.id !== id);
    if (filtered.length === list.length) return false;
    LocalStorageAdapter.setItem(STORAGE_KEYS.TASKS, filtered);
    return true;
  },

  saveAll(tasks: Task[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.TASKS, tasks);
  }
};

// ==========================================
// 6. PAYMENTS REPOSITORY
// ==========================================
export const paymentsStorage = {
  getAll(): Payment[] {
    return LocalStorageAdapter.getItem<Payment[]>(STORAGE_KEYS.PAYMENTS, mockPayments);
  },

  getById(id: string): Payment | undefined {
    return this.getAll().find(p => p.id === id);
  },

  getByProjectId(projectId: string): Payment[] {
    return this.getAll().filter(p => p.projectId === projectId);
  },

  getByClientId(clientId: string): Payment[] {
    return this.getAll().filter(p => p.clientId === clientId);
  },

  create(paymentData: Omit<Payment, 'id' | 'createdAt'>): Payment {
    const list = this.getAll();
    const amount = safeNumber(paymentData.amount, 0);
    const newPayment: Payment = {
      ...paymentData,
      amount,
      id: generateLocalId('pay'),
      createdAt: new Date().toISOString(),
    };

    const updated = [newPayment, ...list];
    LocalStorageAdapter.setItem(STORAGE_KEYS.PAYMENTS, updated);

    // Auto-update project financial status upon payment creation
    if (paymentData.projectId) {
      const proj = projectsStorage.getById(paymentData.projectId);
      if (proj) {
        const projPayments = updated.filter(p => p.projectId === proj.id);
        const totalPaid = projPayments.reduce((acc, p) => acc + safeNumber(p.amount, 0), 0);
        const remaining = Math.max(0, proj.totalAmount - totalPaid);
        projectsStorage.update(proj.id, {
          amountReceived: totalPaid,
          remainingBalance: remaining,
        });
      }
    }

    return newPayment;
  },

  update(id: string, updates: Partial<Payment>): Payment | null {
    const list = this.getAll();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) return null;

    const existing = list[index];
    const oldProjectId = existing.projectId;
    const amount = updates.amount !== undefined ? safeNumber(updates.amount, 0) : existing.amount;

    const updatedPayment: Payment = {
      ...existing,
      ...updates,
      amount,
    };

    list[index] = updatedPayment;
    LocalStorageAdapter.setItem(STORAGE_KEYS.PAYMENTS, list);

    // Recalculate current project financials
    const projectId = updatedPayment.projectId;
    if (projectId) {
      const proj = projectsStorage.getById(projectId);
      if (proj) {
        const projPayments = list.filter(p => p.projectId === proj.id);
        const totalPaid = projPayments.reduce((acc, p) => acc + safeNumber(p.amount, 0), 0);
        projectsStorage.update(proj.id, {
          amountReceived: totalPaid,
          remainingBalance: Math.max(0, proj.totalAmount - totalPaid),
        });
      }
    }

    // Also recalculate old project if projectId was changed
    if (oldProjectId && oldProjectId !== projectId) {
      const oldProj = projectsStorage.getById(oldProjectId);
      if (oldProj) {
        const oldProjPayments = list.filter(p => p.projectId === oldProj.id);
        const totalPaid = oldProjPayments.reduce((acc, p) => acc + safeNumber(p.amount, 0), 0);
        projectsStorage.update(oldProj.id, {
          amountReceived: totalPaid,
          remainingBalance: Math.max(0, oldProj.totalAmount - totalPaid),
        });
      }
    }

    return updatedPayment;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const target = list.find(p => p.id === id);
    if (!target) return false;

    const filtered = list.filter(p => p.id !== id);
    LocalStorageAdapter.setItem(STORAGE_KEYS.PAYMENTS, filtered);

    // Recalculate project balance
    if (target.projectId) {
      const proj = projectsStorage.getById(target.projectId);
      if (proj) {
        const projPayments = filtered.filter(p => p.projectId === proj.id);
        const totalPaid = projPayments.reduce((acc, p) => acc + safeNumber(p.amount, 0), 0);
        projectsStorage.update(proj.id, {
          amountReceived: totalPaid,
          remainingBalance: Math.max(0, proj.totalAmount - totalPaid),
        });
      }
    }

    return true;
  },

  saveAll(payments: Payment[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.PAYMENTS, payments);
  }
};

// ==========================================
// 7. INVOICES REPOSITORY
// ==========================================
export const invoicesStorage = {
  getAll(): Invoice[] {
    return LocalStorageAdapter.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, mockInvoices);
  },

  getById(id: string): Invoice | undefined {
    return this.getAll().find(i => i.id === id);
  },

  getByClientId(clientId: string): Invoice[] {
    return this.getAll().filter(i => i.clientId === clientId);
  },

  create(invoiceData: Omit<Invoice, 'id' | 'createdAt'>): Invoice {
    const list = this.getAll();
    const totalAmount = safeNumber(invoiceData.totalAmount, 0);
    const paidAmount = safeNumber(invoiceData.paidAmount, 0);
    const remainingAmount = Math.max(0, totalAmount - paidAmount);

    const newInvoice: Invoice = {
      ...invoiceData,
      totalAmount,
      paidAmount,
      remainingAmount,
      id: generateLocalId('inv'),
      createdAt: new Date().toISOString(),
    };

    const updated = [newInvoice, ...list];
    LocalStorageAdapter.setItem(STORAGE_KEYS.INVOICES, updated);
    return newInvoice;
  },

  update(id: string, updates: Partial<Invoice>): Invoice | null {
    const list = this.getAll();
    const index = list.findIndex(i => i.id === id);
    if (index === -1) return null;

    const existing = list[index];
    const totalAmount = updates.totalAmount !== undefined ? safeNumber(updates.totalAmount, 0) : existing.totalAmount;
    const paidAmount = updates.paidAmount !== undefined ? safeNumber(updates.paidAmount, 0) : existing.paidAmount;
    const remainingAmount = Math.max(0, totalAmount - paidAmount);

    const updatedInvoice: Invoice = {
      ...existing,
      ...updates,
      totalAmount,
      paidAmount,
      remainingAmount,
    };

    list[index] = updatedInvoice;
    LocalStorageAdapter.setItem(STORAGE_KEYS.INVOICES, list);
    return updatedInvoice;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const filtered = list.filter(i => i.id !== id);
    if (filtered.length === list.length) return false;
    LocalStorageAdapter.setItem(STORAGE_KEYS.INVOICES, filtered);
    return true;
  },

  saveAll(invoices: Invoice[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.INVOICES, invoices);
  }
};

// ==========================================
// 8. FILES & MEDIA METADATA REPOSITORY
// ==========================================
export const filesStorage = {
  getAll(): FileAsset[] {
    return LocalStorageAdapter.getItem<FileAsset[]>(STORAGE_KEYS.FILES, []);
  },

  getById(id: string): FileAsset | undefined {
    return this.getAll().find(f => f.id === id);
  },

  getByClientId(clientId: string): FileAsset[] {
    return this.getAll().filter(f => f.clientId === clientId);
  },

  getByProjectId(projectId: string): FileAsset[] {
    return this.getAll().filter(f => f.projectId === projectId);
  },

  create(fileData: Omit<FileAsset, 'id' | 'uploadedAt'>): FileAsset {
    const list = this.getAll();
    const newFile: FileAsset = {
      ...fileData,
      id: generateLocalId('file'),
      uploadedAt: new Date().toISOString(),
    };

    const updated = [newFile, ...list];
    LocalStorageAdapter.setItem(STORAGE_KEYS.FILES, updated);
    return newFile;
  },

  delete(id: string): boolean {
    const list = this.getAll();
    const filtered = list.filter(f => f.id !== id);
    if (filtered.length === list.length) return false;
    LocalStorageAdapter.setItem(STORAGE_KEYS.FILES, filtered);
    return true;
  },

  saveAll(files: FileAsset[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.FILES, files);
  }
};

// ==========================================
// 9. USERS REPOSITORY
// ==========================================
export const usersStorage = {
  getAll(): User[] {
    return LocalStorageAdapter.getItem<User[]>(STORAGE_KEYS.USERS, mockUsers);
  },

  saveAll(users: User[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.USERS, users);
  }
};

// ==========================================
// 10. ACTIVITY LOGS REPOSITORY
// ==========================================
export const activityLogsStorage = {
  getAll(): ActivityLog[] {
    return LocalStorageAdapter.getItem<ActivityLog[]>(STORAGE_KEYS.ACTIVITY_LOGS, mockActivityLogs);
  },

  log(userId: string, action: string, entityType: ActivityLog['entityType'], entityId: string, details: string): ActivityLog {
    const list = this.getAll();
    const entry: ActivityLog = {
      id: generateLocalId('log'),
      userId,
      action,
      entityType,
      entityId,
      details,
      createdAt: new Date().toISOString(),
    };

    // Keep the most recent 200 logs
    const updated = [entry, ...list].slice(0, 200);
    LocalStorageAdapter.setItem(STORAGE_KEYS.ACTIVITY_LOGS, updated);
    return entry;
  },

  saveAll(logs: ActivityLog[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.ACTIVITY_LOGS, logs);
  }
};

// ==========================================
// 11. FOLLOW-UPS REPOSITORY
// ==========================================
export const followUpsStorage = {
  getAll(): FollowUp[] {
    return LocalStorageAdapter.getItem<FollowUp[]>(STORAGE_KEYS.FOLLOW_UPS, []);
  },

  saveAll(followUps: FollowUp[]): void {
    LocalStorageAdapter.setItem(STORAGE_KEYS.FOLLOW_UPS, followUps);
  }
};

// ==========================================
// 12. AGENCY SETTINGS REPOSITORY
// ==========================================
export const settingsStorage = {
  get(): AgencySettings {
    return LocalStorageAdapter.getItem<AgencySettings>(STORAGE_KEYS.SETTINGS, DEFAULT_AGENCY_SETTINGS);
  },

  update(updates: Partial<AgencySettings>): AgencySettings {
    const existing = this.get();
    const updated: AgencySettings = {
      ...existing,
      ...updates,
    };
    LocalStorageAdapter.setItem(STORAGE_KEYS.SETTINGS, updated);
    return updated;
  }
};

/**
 * Resets storage back to initial demonstration seed data.
 * Safe fallback for development and testing.
 */
export function resetAllDataToDefaults(): void {
  LocalStorageAdapter.setItem(STORAGE_KEYS.CLIENTS, mockClients);
  LocalStorageAdapter.setItem(STORAGE_KEYS.PROJECTS, mockProjects);
  LocalStorageAdapter.setItem(STORAGE_KEYS.SERVICES, mockServices);
  LocalStorageAdapter.setItem(STORAGE_KEYS.TASKS, mockTasks);
  LocalStorageAdapter.setItem(STORAGE_KEYS.PAYMENTS, mockPayments);
  LocalStorageAdapter.setItem(STORAGE_KEYS.INVOICES, mockInvoices);
  LocalStorageAdapter.setItem(STORAGE_KEYS.USERS, mockUsers);
  LocalStorageAdapter.setItem(STORAGE_KEYS.SETTINGS, DEFAULT_AGENCY_SETTINGS);
  LocalStorageAdapter.setItem(STORAGE_KEYS.ACTIVITY_LOGS, mockActivityLogs);
  LocalStorageAdapter.setItem(STORAGE_KEYS.FOLLOW_UPS, []);
  LocalStorageAdapter.setItem(STORAGE_KEYS.FILES, []);
}

