import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  Client, 
  Project, 
  Service, 
  Task, 
  Payment, 
  Invoice, 
  User, 
  ActivityLog, 
  FollowUp, 
  FileAsset, 
  AgencySettings 
} from '../types';
import { 
  clientsStorage, 
  projectsStorage, 
  servicesStorage, 
  projectServicesStorage,
  tasksStorage, 
  paymentsStorage, 
  invoicesStorage, 
  filesStorage, 
  usersStorage, 
  activityLogsStorage, 
  followUpsStorage, 
  settingsStorage, 
  resetAllDataToDefaults,
  IndexedDBAdapter,
  safeNumber,
  generateLocalId
} from '../lib/storage';

export interface AppState {
  clients: Client[];
  projects: Project[];
  services: Service[];
  tasks: Task[];
  payments: Payment[];
  invoices: Invoice[];
  users: User[];
  activityLogs: ActivityLog[];
  followUps: FollowUp[];
  files: FileAsset[];
  agencySettings: AgencySettings;
  isSupabaseActive: boolean;
  isSupabaseConfigured: boolean;
  supabaseStatus: 'connected' | 'demo' | 'error';
  supabaseError: string | null;
  supabaseUrl: string;

  // Clients
  addClient: (client: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Client>;
  updateClient: (id: string, client: Partial<Client>) => Promise<void>;
  archiveClient: (id: string) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;

  // Projects
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'amountReceived' | 'remainingBalance'>) => Promise<Project>;
  updateProject: (id: string, project: Partial<Project>) => Promise<void>;
  archiveProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Services
  addService: (service: Omit<Service, 'id'>) => Promise<Service>;
  updateService: (id: string, service: Partial<Service>) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  toggleServiceActive: (id: string) => Promise<void>;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => Promise<Task>;
  updateTask: (id: string, task: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Payments
  addPayment: (payment: Omit<Payment, 'id' | 'createdAt'>) => Promise<{ success: boolean; error?: string; payment?: Payment }>;
  updatePayment: (id: string, payment: Partial<Payment>) => Promise<void>;
  deletePayment: (id: string) => Promise<void>;

  // Invoices
  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt'>) => Promise<Invoice>;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;

  // Files & Storage
  addFile: (file: Omit<FileAsset, 'id' | 'uploadedAt'>) => Promise<FileAsset>;
  uploadRealFile: (file: File, metadata: { clientId: string; projectId?: string; name?: string }) => Promise<{ success: boolean; error?: string; fileAsset?: FileAsset }>;
  deleteFile: (id: string) => Promise<void>;

  // Follow-ups
  addFollowUp: (followUp: Omit<FollowUp, 'id' | 'createdAt'>) => Promise<FollowUp>;
  updateFollowUp: (id: string, followUp: Partial<FollowUp>) => Promise<void>;

  // Settings
  updateAgencySettings: (settings: Partial<AgencySettings>) => Promise<void>;
  updateSettings: (settings: Partial<AgencySettings>) => Promise<void>;

  // Users / Team
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => Promise<User>;
  updateUser: (id: string, user: Partial<User>) => Promise<void>;

  // Activity Logs & Refresh
  logActivity: (action: string, entityType: ActivityLog['entityType'], entityId: string, details: string) => void;
  refreshRemoteData: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  // Initialize state directly from storage abstraction layer
  const [clients, setClients] = useState<Client[]>(() => clientsStorage.getAll());
  const [projects, setProjects] = useState<Project[]>(() => projectsStorage.getAll());
  const [services, setServices] = useState<Service[]>(() => servicesStorage.getAll());
  const [tasks, setTasks] = useState<Task[]>(() => tasksStorage.getAll());
  const [payments, setPayments] = useState<Payment[]>(() => paymentsStorage.getAll());
  const [invoices, setInvoices] = useState<Invoice[]>(() => invoicesStorage.getAll());
  const [users, setUsers] = useState<User[]>(() => usersStorage.getAll());
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => activityLogsStorage.getAll());
  const [followUps, setFollowUps] = useState<FollowUp[]>(() => followUpsStorage.getAll());
  const [files, setFiles] = useState<FileAsset[]>(() => filesStorage.getAll());
  const [agencySettings, setAgencySettings] = useState<AgencySettings>(() => settingsStorage.get());

  // Supabase state: explicitly documented as local-first storage mode
  const isSupabaseConfigured = false;
  const isSupabaseActive = false;
  const supabaseStatus: 'connected' | 'demo' | 'error' = 'demo';
  const supabaseError: string | null = null;
  const supabaseUrl = '';

  // Log activity helper
  const logActivity = useCallback((action: string, entityType: ActivityLog['entityType'], entityId: string, details: string) => {
    const entry = activityLogsStorage.log('usr_current', action, entityType, entityId, details);
    setActivityLogs(prev => [entry, ...prev].slice(0, 200));
  }, []);

  // Reload data from storage (for tab synchronization or manual refresh)
  const refreshRemoteData = useCallback(async () => {
    setClients(clientsStorage.getAll());
    setProjects(projectsStorage.getAll());
    setServices(servicesStorage.getAll());
    setTasks(tasksStorage.getAll());
    setPayments(paymentsStorage.getAll());
    setInvoices(invoicesStorage.getAll());
    setUsers(usersStorage.getAll());
    setActivityLogs(activityLogsStorage.getAll());
    setFollowUps(followUpsStorage.getAll());
    setFiles(filesStorage.getAll());
    setAgencySettings(settingsStorage.get());
  }, []);

  // Reset all data to initial seed demonstration data
  const resetAllData = useCallback(async () => {
    resetAllDataToDefaults();
    await refreshRemoteData();
  }, [refreshRemoteData]);

  // ==========================================
  // CLIENT ACTIONS
  // ==========================================
  const addClient = async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>): Promise<Client> => {
    const newClient = clientsStorage.create(clientData);
    setClients(prev => [newClient, ...prev]);
    logActivity('Created', 'Client', newClient.id, `Created client "${newClient.name}" (${newClient.businessName})`);
    return newClient;
  };

  const updateClient = async (id: string, updates: Partial<Client>): Promise<void> => {
    const updated = clientsStorage.update(id, updates);
    if (updated) {
      setClients(prev => prev.map(c => c.id === id ? updated : c));
      logActivity('Updated', 'Client', id, `Updated details for client "${updated.name}"`);
    }
  };

  const archiveClient = async (id: string): Promise<void> => {
    await updateClient(id, { status: 'Archived' });
  };

  const deleteClient = async (id: string): Promise<void> => {
    const client = clientsStorage.getById(id);
    const clientName = client?.name || id;
    clientsStorage.delete(id);
    setClients(prev => prev.filter(c => c.id !== id));
    logActivity('Deleted', 'Client', id, `Deleted client "${clientName}"`);
  };

  // ==========================================
  // PROJECT ACTIONS
  // ==========================================
  const addProject = async (projectData: Omit<Project, 'id' | 'createdAt' | 'amountReceived' | 'remainingBalance'>): Promise<Project> => {
    const newProject = projectsStorage.create({
      ...projectData,
      amountReceived: safeNumber(projectData.advance, 0),
      remainingBalance: Math.max(0, safeNumber(projectData.totalAmount, 0) - safeNumber(projectData.advance, 0)),
    });
    setProjects(prev => [newProject, ...prev]);
    logActivity('Created', 'Project', newProject.id, `Created project "${newProject.name}" ($${newProject.totalAmount.toLocaleString()})`);
    return newProject;
  };

  const updateProject = async (id: string, updates: Partial<Project>): Promise<void> => {
    const updated = projectsStorage.update(id, updates);
    if (updated) {
      setProjects(prev => prev.map(p => p.id === id ? updated : p));
      logActivity('Updated', 'Project', id, `Updated project "${updated.name}"`);
    }
  };

  const archiveProject = async (id: string): Promise<void> => {
    await updateProject(id, { status: 'Cancelled' });
    logActivity('Archived', 'Project', id, `Archived project`);
  };

  const deleteProject = async (id: string): Promise<void> => {
    const project = projectsStorage.getById(id);
    const projectName = project?.name || id;
    const success = projectsStorage.delete(id);
    if (success) {
      setProjects(prev => prev.filter(p => p.id !== id));
      setTasks(prev => prev.filter(t => t.projectId !== id));
      setPayments(prev => prev.filter(p => p.projectId !== id));
      logActivity('Deleted', 'Project', id, `Deleted project "${projectName}"`);
    }
  };

  // ==========================================
  // SERVICE ACTIONS
  // ==========================================
  const addService = async (serviceData: Omit<Service, 'id'>): Promise<Service> => {
    const newService = servicesStorage.create(serviceData);
    setServices(prev => [...prev, newService]);
    logActivity('Created', 'Service', newService.id, `Added service "${newService.name}"`);
    return newService;
  };

  const updateService = async (id: string, updates: Partial<Service>): Promise<void> => {
    const updated = servicesStorage.update(id, updates);
    if (updated) {
      setServices(prev => prev.map(s => s.id === id ? updated : s));
      logActivity('Updated', 'Service', id, `Updated service "${updated.name}"`);
    }
  };

  const deleteService = async (id: string): Promise<void> => {
    const service = servicesStorage.getById(id);
    const serviceName = service?.name || id;
    const success = servicesStorage.delete(id);
    if (success) {
      setServices(prev => prev.filter(s => s.id !== id));
      logActivity('Deleted', 'Service', id, `Deleted service "${serviceName}"`);
    }
  };

  const toggleServiceActive = async (id: string): Promise<void> => {
    const current = services.find(s => s.id === id);
    if (current) {
      await updateService(id, { isActive: !current.isActive });
    }
  };

  // ==========================================
  // TASK ACTIONS
  // ==========================================
  const addTask = async (taskData: Omit<Task, 'id' | 'createdAt'>): Promise<Task> => {
    const newTask = tasksStorage.create(taskData);
    setTasks(prev => [newTask, ...prev]);
    logActivity('Created', 'Task', newTask.id, `Created task "${newTask.title}"`);
    return newTask;
  };

  const updateTask = async (id: string, updates: Partial<Task>): Promise<void> => {
    const updated = tasksStorage.update(id, updates);
    if (updated) {
      setTasks(prev => prev.map(t => t.id === id ? updated : t));
      logActivity('Updated', 'Task', id, `Updated task "${updated.title}" status to "${updated.status}"`);
    }
  };

  const deleteTask = async (id: string): Promise<void> => {
    const task = tasksStorage.getById(id);
    const taskTitle = task?.title || id;
    const success = tasksStorage.delete(id);
    if (success) {
      setTasks(prev => prev.filter(t => t.id !== id));
      logActivity('Deleted', 'Task', id, `Deleted task "${taskTitle}"`);
    }
  };

  // ==========================================
  // PAYMENT ACTIONS
  // ==========================================
  const addPayment = async (paymentData: Omit<Payment, 'id' | 'createdAt'>): Promise<{ success: boolean; error?: string; payment?: Payment }> => {
    try {
      const amount = safeNumber(paymentData.amount, 0);
      if (amount <= 0) {
        return { success: false, error: 'Payment amount must be greater than 0' };
      }

      // Check project balance to prevent accidental overpayment
      if (paymentData.projectId) {
        const proj = projectsStorage.getById(paymentData.projectId);
        if (proj) {
          const currentReceived = safeNumber(proj.amountReceived, 0);
          const totalAmount = safeNumber(proj.totalAmount, 0);
          const remaining = Math.max(0, totalAmount - currentReceived);
          if (amount > remaining) {
            return { 
              success: false, 
              error: `Payment of $${amount.toLocaleString()} exceeds remaining project balance of $${remaining.toLocaleString()}.` 
            };
          }
        }
      }

      const newPayment = paymentsStorage.create(paymentData);
      setPayments(prev => [newPayment, ...prev]);

      // Re-read updated projects to reflect automatic remainingBalance update
      setProjects(projectsStorage.getAll());

      logActivity('Recorded', 'Payment', newPayment.id, `Recorded payment of $${newPayment.amount.toLocaleString()} via ${newPayment.paymentMethod}`);
      return { success: true, payment: newPayment };
    } catch (err: any) {
      return { success: false, error: err.message || 'Payment recording failed' };
    }
  };

  const updatePayment = async (id: string, updates: Partial<Payment>): Promise<void> => {
    const updated = paymentsStorage.update(id, updates);
    if (updated) {
      setPayments(prev => prev.map(p => p.id === id ? updated : p));
      setProjects(projectsStorage.getAll());
      logActivity('Updated', 'Payment', id, `Updated payment #${id}`);
    }
  };

  const deletePayment = async (id: string): Promise<void> => {
    const payment = paymentsStorage.getById(id);
    const amount = payment?.amount ? `$${payment.amount.toLocaleString()}` : '';
    const success = paymentsStorage.delete(id);
    if (success) {
      setPayments(prev => prev.filter(p => p.id !== id));
      setProjects(projectsStorage.getAll());
      logActivity('Deleted', 'Payment', id, `Deleted payment #${id} ${amount}`.trim());
    }
  };

  // ==========================================
  // INVOICE ACTIONS
  // ==========================================
  const addInvoice = async (invoiceData: Omit<Invoice, 'id' | 'createdAt'>): Promise<Invoice> => {
    const newInvoice = invoicesStorage.create(invoiceData);
    setInvoices(prev => [newInvoice, ...prev]);
    logActivity('Created', 'Invoice', newInvoice.id, `Generated invoice ${newInvoice.invoiceNumber}`);
    return newInvoice;
  };

  const updateInvoice = async (id: string, updates: Partial<Invoice>): Promise<void> => {
    const updated = invoicesStorage.update(id, updates);
    if (updated) {
      setInvoices(prev => prev.map(i => i.id === id ? updated : i));
      logActivity('Updated', 'Invoice', id, `Updated invoice ${updated.invoiceNumber}`);
    }
  };

  const deleteInvoice = async (id: string): Promise<void> => {
    const invoice = invoicesStorage.getById(id);
    const invNumber = invoice?.invoiceNumber || id;
    const success = invoicesStorage.delete(id);
    if (success) {
      setInvoices(prev => prev.filter(i => i.id !== id));
      logActivity('Deleted', 'Invoice', id, `Deleted invoice ${invNumber}`);
    }
  };

  // ==========================================
  // FILES & MEDIA (IndexedDB + Storage)
  // ==========================================
  const addFile = async (fileData: Omit<FileAsset, 'id' | 'uploadedAt'>): Promise<FileAsset> => {
    const newFile = filesStorage.create(fileData);
    setFiles(prev => [newFile, ...prev]);
    logActivity('Uploaded', 'File', newFile.id, `Added file record "${newFile.name}"`);
    return newFile;
  };

  const uploadRealFile = async (
    file: File, 
    metadata: { clientId: string; projectId?: string; name?: string }
  ): Promise<{ success: boolean; error?: string; fileAsset?: FileAsset }> => {
    try {
      const fileId = generateLocalId('file');
      const fileName = metadata.name || file.name;

      // Store binary data safely in browser IndexedDB (or fallback to object URL)
      const objectUrl = await IndexedDBAdapter.saveFile(fileId, file);

      const fileAsset: FileAsset = {
        id: fileId,
        clientId: metadata.clientId,
        projectId: metadata.projectId || undefined,
        name: fileName,
        type: file.type || 'application/octet-stream',
        size: file.size,
        url: objectUrl,
        storagePath: `local://media_files/${fileId}`,
        uploadedBy: 'Local User',
        uploadedAt: new Date().toISOString(),
      };

      filesStorage.create(fileAsset);
      setFiles(prev => [fileAsset, ...prev]);
      logActivity('Uploaded', 'File', fileAsset.id, `Uploaded "${fileName}" to local storage`);

      return { success: true, fileAsset };
    } catch (err: any) {
      return { success: false, error: err.message || 'File upload failed' };
    }
  };

  const deleteFile = async (id: string): Promise<void> => {
    await IndexedDBAdapter.deleteFile(id);
    filesStorage.delete(id);
    setFiles(prev => prev.filter(f => f.id !== id));
    logActivity('Deleted', 'File', id, `Deleted file asset #${id}`);
  };

  // ==========================================
  // FOLLOW-UPS
  // ==========================================
  const addFollowUp = async (followUpData: Omit<FollowUp, 'id' | 'createdAt'>): Promise<FollowUp> => {
    const list = followUpsStorage.getAll();
    const newFollowUp: FollowUp = {
      ...followUpData,
      id: generateLocalId('fup'),
      createdAt: new Date().toISOString(),
    };
    const updated = [newFollowUp, ...list];
    followUpsStorage.saveAll(updated);
    setFollowUps(updated);
    logActivity('Created', 'FollowUp', newFollowUp.id, `Scheduled follow-up for client ${newFollowUp.clientId}`);
    return newFollowUp;
  };

  const updateFollowUp = async (id: string, updates: Partial<FollowUp>): Promise<void> => {
    const list = followUpsStorage.getAll();
    const updated = list.map(f => f.id === id ? { ...f, ...updates } : f);
    followUpsStorage.saveAll(updated);
    setFollowUps(updated);
  };

  // ==========================================
  // SETTINGS
  // ==========================================
  const updateAgencySettings = async (updates: Partial<AgencySettings>): Promise<void> => {
    const updated = settingsStorage.update(updates);
    setAgencySettings(updated);
    logActivity('Updated', 'Settings', 'agency', 'Updated agency profile settings');
  };

  // ==========================================
  // USERS / TEAM
  // ==========================================
  const addUser = async (userData: Omit<User, 'id' | 'createdAt'>): Promise<User> => {
    const list = usersStorage.getAll();
    const newUser: User = {
      ...userData,
      id: generateLocalId('usr'),
      createdAt: new Date().toISOString(),
    };
    const updated = [...list, newUser];
    usersStorage.saveAll(updated);
    setUsers(updated);
    logActivity('Added', 'User', newUser.id, `Added team member "${newUser.name}"`);
    return newUser;
  };

  const updateUser = async (id: string, updates: Partial<User>): Promise<void> => {
    const list = usersStorage.getAll();
    const updated = list.map(u => u.id === id ? { ...u, ...updates } : u);
    usersStorage.saveAll(updated);
    setUsers(updated);
  };

  return (
    <AppContext.Provider
      value={{
        clients,
        projects,
        services,
        tasks,
        payments,
        invoices,
        users,
        activityLogs,
        followUps,
        files,
        agencySettings,
        isSupabaseActive,
        isSupabaseConfigured,
        supabaseStatus,
        supabaseError,
        supabaseUrl,
        addClient,
        updateClient,
        archiveClient,
        deleteClient,
        addProject,
        updateProject,
        archiveProject,
        deleteProject,
        addService,
        updateService,
        deleteService,
        toggleServiceActive,
        addTask,
        updateTask,
        deleteTask,
        addPayment,
        updatePayment,
        deletePayment,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        addFile,
        uploadRealFile,
        deleteFile,
        addFollowUp,
        updateFollowUp,
        updateAgencySettings,
        updateSettings: updateAgencySettings,
        addUser,
        updateUser,
        logActivity,
        refreshRemoteData,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
