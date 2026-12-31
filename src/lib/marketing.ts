import { Deliverable, ContentItem, MediaItem, Client, Project, DeliverableStatus } from '../types';

export interface ClientMarketingSummary {
  totalDeliverables: number;
  completedDeliverables: number;
  pendingDeliverables: number;
  publishedContent: number;
  scheduledContent: number;
  totalMediaFiles: number;
  totalMediaSizeBytes: number;
  overdueDeliverables: number;
}

export interface ProjectMarketingSummary {
  totalDeliverables: number;
  completedDeliverables: number;
  pendingDeliverables: number;
  publishedContent: number;
  scheduledContent: number;
  totalMediaFiles: number;
  totalMediaSizeBytes: number;
  overdueDeliverables: number;
}

export interface DashboardMarketingMetrics {
  totalDeliverables: number;
  completedDeliverables: number;
  pendingDeliverables: number;
  contentScheduled: number;
  contentPublished: number;
  mediaFiles: number;
  overdueDeliverables: number;
}

export interface StorageStats {
  totalFiles: number;
  imagesCount: number;
  videosCount: number;
  documentsCount: number;
  totalSizeBytes: number;
  formattedSize: string;
}

/**
 * Checks if a deliverable is overdue:
 * Due date has passed and status is not Completed or Cancelled.
 */
export function isDeliverableOverdue(dueDate: string, status: DeliverableStatus): boolean {
  if (status === 'Completed' || status === 'Cancelled') {
    return false;
  }
  if (!dueDate) return false;
  
  const due = new Date(dueDate);
  if (isNaN(due.getTime())) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDay = new Date(due);
  dueDay.setHours(0, 0, 0, 0);

  return dueDay < today;
}

/**
 * Format raw bytes into human-readable size string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0 || !bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Calculates real-time marketing metrics for a specific client
 */
export function calculateClientMarketingSummary(
  clientId: string,
  deliverables: Deliverable[],
  contentItems: ContentItem[],
  mediaItems: MediaItem[]
): ClientMarketingSummary {
  const clientDeliverables = deliverables.filter(d => d.clientId === clientId);
  const clientContent = contentItems.filter(c => c.clientId === clientId);
  const clientMedia = mediaItems.filter(m => m.clientId === clientId);

  const completedDeliverables = clientDeliverables.filter(d => d.status === 'Completed').length;
  const pendingDeliverables = clientDeliverables.filter(d => d.status !== 'Completed' && d.status !== 'Cancelled').length;
  const overdueDeliverables = clientDeliverables.filter(d => isDeliverableOverdue(d.dueDate, d.status)).length;

  const publishedContent = clientContent.filter(c => c.status === 'Published').length;
  const scheduledContent = clientContent.filter(c => c.status === 'Scheduled').length;

  const totalMediaFiles = clientMedia.length;
  const totalMediaSizeBytes = clientMedia.reduce((sum, m) => sum + (Number(m.fileSize) || 0), 0);

  return {
    totalDeliverables: clientDeliverables.length,
    completedDeliverables,
    pendingDeliverables,
    publishedContent,
    scheduledContent,
    totalMediaFiles,
    totalMediaSizeBytes,
    overdueDeliverables,
  };
}

/**
 * Calculates real-time marketing metrics for a specific project
 */
export function calculateProjectMarketingSummary(
  projectId: string,
  deliverables: Deliverable[],
  contentItems: ContentItem[],
  mediaItems: MediaItem[]
): ProjectMarketingSummary {
  const projDeliverables = deliverables.filter(d => d.projectId === projectId);
  const projContent = contentItems.filter(c => c.projectId === projectId);
  const projMedia = mediaItems.filter(m => m.projectId === projectId);

  const completedDeliverables = projDeliverables.filter(d => d.status === 'Completed').length;
  const pendingDeliverables = projDeliverables.filter(d => d.status !== 'Completed' && d.status !== 'Cancelled').length;
  const overdueDeliverables = projDeliverables.filter(d => isDeliverableOverdue(d.dueDate, d.status)).length;

  const publishedContent = projContent.filter(c => c.status === 'Published').length;
  const scheduledContent = projContent.filter(c => c.status === 'Scheduled').length;

  const totalMediaFiles = projMedia.length;
  const totalMediaSizeBytes = projMedia.reduce((sum, m) => sum + (Number(m.fileSize) || 0), 0);

  return {
    totalDeliverables: projDeliverables.length,
    completedDeliverables,
    pendingDeliverables,
    publishedContent,
    scheduledContent,
    totalMediaFiles,
    totalMediaSizeBytes,
    overdueDeliverables,
  };
}

/**
 * Calculates real-time agency-wide marketing metrics for the executive dashboard
 */
export function calculateDashboardMarketingMetrics(
  deliverables: Deliverable[],
  contentItems: ContentItem[],
  mediaItems: MediaItem[]
): DashboardMarketingMetrics {
  const totalDeliverables = deliverables.length;
  const completedDeliverables = deliverables.filter(d => d.status === 'Completed').length;
  const pendingDeliverables = deliverables.filter(d => d.status !== 'Completed' && d.status !== 'Cancelled').length;
  const overdueDeliverables = deliverables.filter(d => isDeliverableOverdue(d.dueDate, d.status)).length;

  const contentScheduled = contentItems.filter(c => c.status === 'Scheduled').length;
  const contentPublished = contentItems.filter(c => c.status === 'Published').length;
  const mediaFiles = mediaItems.length;

  return {
    totalDeliverables,
    completedDeliverables,
    pendingDeliverables,
    contentScheduled,
    contentPublished,
    mediaFiles,
    overdueDeliverables,
  };
}

/**
 * Calculates storage statistics across all or filtered media items
 */
export function calculateStorageStats(media: MediaItem[]): StorageStats {
  const totalFiles = media.length;
  const totalSizeBytes = media.reduce((acc, m) => acc + (Number(m.fileSize) || 0), 0);

  let imagesCount = 0;
  let videosCount = 0;
  let documentsCount = 0;

  for (const item of media) {
    const cat = item.category?.toLowerCase() || '';
    const type = item.fileType?.toLowerCase() || '';
    const name = item.fileName?.toLowerCase() || '';

    if (
      cat === 'images' || 
      cat === 'logos' || 
      cat === 'posters' || 
      cat === 'banners' || 
      type.includes('image') || 
      /\.(jpg|jpeg|png|gif|svg|webp)$/.test(name)
    ) {
      imagesCount++;
    } else if (
      cat === 'videos' || 
      type.includes('video') || 
      /\.(mp4|mov|avi|wmv|mkv)$/.test(name)
    ) {
      videosCount++;
    } else if (
      cat === 'documents' || 
      type.includes('pdf') || 
      type.includes('doc') || 
      type.includes('text') || 
      /\.(pdf|docx?|txt|xlsx?|csv)$/.test(name)
    ) {
      documentsCount++;
    }
  }

  return {
    totalFiles,
    imagesCount,
    videosCount,
    documentsCount,
    totalSizeBytes,
    formattedSize: formatBytes(totalSizeBytes),
  };
}

/**
 * Deliverable Input Validation
 */
export function validateDeliverableInput(
  data: Partial<Deliverable>,
  clients: Client[],
  projects: Project[]
): { isValid: boolean; error?: string } {
  if (!data.title || !data.title.trim()) {
    return { isValid: false, error: 'Deliverable title is required.' };
  }

  if (!data.clientId) {
    return { isValid: false, error: 'Client association is required.' };
  }

  const clientExists = clients.some(c => c.id === data.clientId);
  if (!clientExists) {
    return { isValid: false, error: 'Associated client does not exist.' };
  }

  if (data.projectId) {
    const projectExists = projects.some(p => p.id === data.projectId);
    if (!projectExists) {
      return { isValid: false, error: 'Associated project does not exist.' };
    }
  }

  if (data.quantity !== undefined && data.quantity < 0) {
    return { isValid: false, error: 'Deliverable quantity cannot be negative.' };
  }

  if (data.completedQuantity !== undefined && data.completedQuantity < 0) {
    return { isValid: false, error: 'Completed quantity cannot be negative.' };
  }

  const qty = data.quantity !== undefined ? data.quantity : 1;
  const completedQty = data.completedQuantity !== undefined ? data.completedQuantity : 0;

  if (completedQty > qty) {
    return { isValid: false, error: 'Completed quantity cannot exceed total quantity.' };
  }

  if (data.dueDate) {
    const d = new Date(data.dueDate);
    if (isNaN(d.getTime())) {
      return { isValid: false, error: 'Invalid due date format.' };
    }
  }

  return { isValid: true };
}

/**
 * Content Item Input Validation
 */
export function validateContentItemInput(
  data: Partial<ContentItem>,
  clients: Client[],
  projects: Project[],
  media: MediaItem[]
): { isValid: boolean; error?: string } {
  if (!data.title || !data.title.trim()) {
    return { isValid: false, error: 'Content title is required.' };
  }

  if (!data.clientId) {
    return { isValid: false, error: 'Client association is required.' };
  }

  const clientExists = clients.some(c => c.id === data.clientId);
  if (!clientExists) {
    return { isValid: false, error: 'Associated client does not exist.' };
  }

  if (data.projectId) {
    const projectExists = projects.some(p => p.id === data.projectId);
    if (!projectExists) {
      return { isValid: false, error: 'Associated project does not exist.' };
    }
  }

  if (data.mediaReferenceId) {
    const mediaExists = media.some(m => m.id === data.mediaReferenceId);
    if (!mediaExists) {
      return { isValid: false, error: 'Referenced media asset does not exist.' };
    }
  }

  if (data.scheduledDate) {
    const d = new Date(data.scheduledDate);
    if (isNaN(d.getTime())) {
      return { isValid: false, error: 'Invalid scheduled date format.' };
    }
  }

  return { isValid: true };
}

/**
 * Media Item Input Validation
 */
export function validateMediaItemInput(
  data: Partial<MediaItem>,
  clients: Client[],
  projects: Project[]
): { isValid: boolean; error?: string } {
  if (!data.fileName || !data.fileName.trim()) {
    return { isValid: false, error: 'File name is required.' };
  }

  if (!data.clientId) {
    return { isValid: false, error: 'Client association is required.' };
  }

  const clientExists = clients.some(c => c.id === data.clientId);
  if (!clientExists) {
    return { isValid: false, error: 'Associated client does not exist.' };
  }

  if (data.projectId) {
    const projectExists = projects.some(p => p.id === data.projectId);
    if (!projectExists) {
      return { isValid: false, error: 'Associated project does not exist.' };
    }
  }

  if (data.fileSize !== undefined && data.fileSize < 0) {
    return { isValid: false, error: 'File size cannot be negative.' };
  }

  return { isValid: true };
}
