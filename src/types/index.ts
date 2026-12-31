export type ClientStatus = 'Lead' | 'Active' | 'Inactive' | 'Completed' | 'Archived';

export interface Client {
  id: string;
  name: string;
  businessName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  registrationDate: string;
  arrivalDate?: string;
  source: string;
  status: ClientStatus;
  notes?: string;
  advanceAmount?: number;
  remainingBalance?: number;
  totalAmount?: number;
  createdAt: string;
  updatedAt: string;
}

export type ProjectStatus = 'Planning' | 'Planned' | 'In Progress' | 'Review' | 'Revision' | 'Completed' | 'Cancelled' | 'On Hold';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface Project {
  id: string;
  clientId: string;
  name: string;
  description: string;
  projectType?: string;
  serviceIds: string[];
  startDate: string;
  dueDate: string;
  deadline?: string;
  completionDate?: string;
  totalAmount: number;
  amountReceived: number;
  advance?: number;
  remainingBalance: number;
  status: ProjectStatus;
  priority: Priority;
  assignedTeamMemberId: string;
  notes?: string;
  createdAt: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  price?: number;
  category?: string;
  billingType?: 'One-time' | 'Recurring' | 'Hourly';
  isActive: boolean;
  status?: 'Active' | 'Inactive';
}

export interface ProjectService {
  id: string;
  projectId: string;
  serviceId: string;
  clientId?: string;
  customPrice?: number;
  createdAt: string;
}

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'JazzCash' | 'Easypaisa' | 'Credit Card' | 'Stripe' | 'PayPal' | 'Other';

export interface Payment {
  id: string;
  clientId: string;
  projectId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export type TaskStatus = 'Pending' | 'In Progress' | 'Review' | 'Completed' | 'Cancelled';

export interface Task {
  id: string;
  projectId: string;
  clientId: string;
  title: string;
  description: string;
  assignedUserId: string;
  startDate: string;
  dueDate: string;
  priority: Priority;
  status: TaskStatus;
  notes?: string;
  createdAt: string;
}

export type InvoiceStatus = 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  projectId?: string;
  items: InvoiceItem[];
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  createdAt: string;
}

export interface FileAsset {
  id: string;
  clientId: string;
  projectId?: string;
  name: string;
  type: string; // e.g., 'image/png', 'application/pdf'
  size: number;
  url: string;
  storagePath?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export type Role = 'Admin' | 'Project Manager' | 'Manager' | 'Designer' | 'Developer' | 'Video Editor' | 'Social Media Manager' | 'Accountant' | 'Team Member' | 'Staff';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  entityType: 'Client' | 'Project' | 'Service' | 'Payment' | 'Invoice' | 'Task' | 'File' | 'User' | 'Settings' | 'FollowUp' | 'Deliverable' | 'Content' | 'Media';
  entityId: string;
  details: string;
  createdAt: string;
}

// ==========================================
// PHASE 5: DIGITAL MARKETING TYPES
// ==========================================

export type DeliverableType = 
  | 'Social Media Post'
  | 'Facebook Post'
  | 'Instagram Post'
  | 'TikTok Post'
  | 'WhatsApp Content'
  | 'Poster'
  | 'Banner'
  | 'Facebook Cover'
  | 'Instagram Creative'
  | 'Video Ad'
  | 'Reel'
  | 'Logo'
  | 'SEO Content'
  | 'Website Content'
  | 'AI Prompt'
  | 'Other';

export type DeliverableStatus = 
  | 'Pending'
  | 'In Progress'
  | 'Review'
  | 'Approved'
  | 'Completed'
  | 'Cancelled';

export type DeliverablePlatform = 
  | 'Facebook'
  | 'Instagram'
  | 'TikTok'
  | 'WhatsApp'
  | 'YouTube'
  | 'Website'
  | 'Other';

export interface Deliverable {
  id: string;
  clientId: string;
  projectId?: string;
  title: string;
  type: DeliverableType;
  description: string;
  status: DeliverableStatus;
  priority: Priority;
  dueDate: string;
  assignedTo: string;
  platform: DeliverablePlatform;
  quantity: number;
  completedQuantity: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ContentPlatform = 
  | 'Facebook'
  | 'Instagram'
  | 'TikTok'
  | 'WhatsApp'
  | 'YouTube'
  | 'Website'
  | 'Other';

export type ContentStatus = 
  | 'Idea'
  | 'Draft'
  | 'In Review'
  | 'Approved'
  | 'Scheduled'
  | 'Published'
  | 'Archived';

export type ContentType = 
  | 'Post'
  | 'Reel'
  | 'Story'
  | 'Video'
  | 'Poster'
  | 'Banner'
  | 'Article'
  | 'Advertisement'
  | 'Other';

export interface ContentItem {
  id: string;
  clientId: string;
  projectId?: string;
  title: string;
  platform: ContentPlatform;
  contentType: ContentType;
  caption: string;
  hashtags: string;
  mediaReferenceId?: string;
  scheduledDate?: string;
  publishedDate?: string;
  status: ContentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type MediaCategory = 
  | 'Images'
  | 'Videos'
  | 'Documents'
  | 'Logos'
  | 'Posters'
  | 'Banners'
  | 'Social Media'
  | 'Project Files'
  | 'Other';

export interface MediaItem {
  id: string;
  clientId: string;
  projectId?: string;
  fileName: string;
  fileType: string;
  fileSize: number; // in bytes
  category: MediaCategory;
  storagePath?: string;
  localReference?: string;
  url?: string;
  uploadedAt: string;
  uploadedBy: string;
  description?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type FollowUpStatus = 'Pending' | 'Completed' | 'Cancelled';

export interface FollowUp {
  id: string;
  clientId: string;
  followUpDate: string;
  followUpType: string;
  notes: string;
  assignedUserId: string;
  status: FollowUpStatus;
  createdAt: string;
}

export interface AgencySettings {
  agencyName: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  currency: string;
  currencySymbol: string;
  currencyCode: string;
  taxRate: number;
  invoicePrefix: string;
  bankDetails: string;
  logoUrl?: string;
}
