import { Payment, Project } from '../types';

export interface ProjectFinancials {
  totalAmount: number;
  totalReceived: number;
  remainingBalance: number;
  paymentCount: number;
  paymentPercentage: number;
  paymentProgress: number;
}

export interface ClientFinancials {
  totalProjectValue: number;
  totalReceived: number;
  totalOutstanding: number;
  projectCount: number;
  activeProjectCount: number;
  completedProjectCount: number;
}

export interface AgencyFinancialMetrics {
  totalProjectValue: number;
  totalReceived: number;
  totalOutstanding: number;
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  collectionRate: number;
}

/**
 * Calculates financial summary for a specific project based on its actual payments
 */
export function calculateProjectFinancials(project: Project, payments: Payment[]): ProjectFinancials {
  const projectPayments = payments.filter(p => p.projectId === project.id);
  const totalReceived = projectPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalAmount = Number(project.totalAmount ?? (project as any).projectValue ?? (project as any).value) || 0;
  const remainingBalance = Math.max(0, totalAmount - totalReceived);
  const paymentPercentage = totalAmount > 0 ? Math.min(100, (totalReceived / totalAmount) * 100) : 0;

  const roundedProgress = Math.round(paymentPercentage * 10) / 10;

  return {
    totalAmount,
    totalReceived,
    remainingBalance,
    paymentCount: projectPayments.length,
    paymentPercentage: roundedProgress,
    paymentProgress: roundedProgress,
  };
}

/**
 * Validates whether a new payment is permissible under strict business rules
 */
export function validatePaymentAttempt(
  project: Project,
  existingPayments: Payment[],
  newAmount: number
): { isValid: boolean; errorMessage?: string; remainingBalance: number } {
  if (isNaN(newAmount) || newAmount <= 0) {
    return {
      isValid: false,
      errorMessage: 'Payment amount must be greater than $0.',
      remainingBalance: 0,
    };
  }

  const financials = calculateProjectFinancials(project, existingPayments);
  
  if (newAmount > financials.remainingBalance) {
    return {
      isValid: false,
      errorMessage: `Payment amount ($${newAmount.toLocaleString()}) exceeds the remaining balance ($${financials.remainingBalance.toLocaleString()}). Overpayment is not allowed.`,
      remainingBalance: financials.remainingBalance,
    };
  }

  return {
    isValid: true,
    remainingBalance: financials.remainingBalance - newAmount,
  };
}

/**
 * Calculates aggregated financial figures for a client
 */
export function calculateClientFinancials(
  clientId: string,
  projects: Project[],
  payments: Payment[]
): ClientFinancials {
  const clientProjects = projects.filter(p => p.clientId === clientId && p.status !== 'Cancelled');
  const clientPayments = payments.filter(p => p.clientId === clientId);

  const totalProjectValue = clientProjects.reduce((sum, p) => sum + (Number(p.totalAmount ?? (p as any).projectValue ?? (p as any).value) || 0), 0);
  const totalReceived = clientPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalOutstanding = Math.max(0, totalProjectValue - totalReceived);

  const activeProjectCount = clientProjects.filter(p => p.status === 'In Progress' || p.status === 'Review').length;
  const completedProjectCount = clientProjects.filter(p => p.status === 'Completed').length;

  return {
    totalProjectValue,
    totalReceived,
    totalOutstanding,
    projectCount: clientProjects.length,
    activeProjectCount,
    completedProjectCount,
  };
}

/**
 * Aggregates overall agency financial metrics
 */
export function calculateAgencyFinancialMetrics(
  projects: Project[],
  payments: Payment[]
): AgencyFinancialMetrics {
  const validProjects = projects.filter(p => p.status !== 'Cancelled');
  const totalProjectValue = validProjects.reduce((sum, p) => sum + (Number(p.totalAmount ?? (p as any).projectValue ?? (p as any).value) || 0), 0);
  const totalReceived = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalOutstanding = Math.max(0, totalProjectValue - totalReceived);
  const collectionRate = totalProjectValue > 0 ? Math.round((totalReceived / totalProjectValue) * 100) : 0;

  return {
    totalProjectValue,
    totalReceived,
    totalOutstanding,
    totalProjects: validProjects.length,
    activeProjects: validProjects.filter(p => p.status === 'In Progress').length,
    completedProjects: validProjects.filter(p => p.status === 'Completed').length,
    collectionRate,
  };
}
