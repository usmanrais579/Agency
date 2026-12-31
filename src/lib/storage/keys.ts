/**
 * Local-first Storage Keys & Configuration
 * Ensures consistent namespace and prevents collisions
 */

export const STORAGE_KEYS = {
  CLIENTS: 'agencypro_clients',
  PROJECTS: 'agencypro_projects',
  SERVICES: 'agencypro_services',
  PROJECT_SERVICES: 'agencypro_project_services',
  TASKS: 'agencypro_tasks',
  PAYMENTS: 'agencypro_payments',
  INVOICES: 'agencypro_invoices',
  USERS: 'agencypro_users',
  FILES: 'agencypro_files',
  DELIVERABLES: 'agencypro_deliverables',
  CONTENT: 'agencypro_content',
  MEDIA: 'agencypro_media',
  ACTIVITY_LOGS: 'agencypro_activity_logs',
  FOLLOW_UPS: 'agencypro_follow_ups',
  SETTINGS: 'agencypro_settings',
  AUTH_USER: 'agencypro_auth_user',
  STORAGE_VERSION: 'agencypro_storage_version',
} as const;

export const CURRENT_STORAGE_VERSION = '1.0.0';
