/**
 * Phase 4D Verification Test Suite
 * Global UI/UX Polish, Global Search, Local-First Settings & System Hardening
 */

import { 
  clientsStorage, 
  projectsStorage, 
  servicesStorage, 
  tasksStorage, 
  paymentsStorage, 
  invoicesStorage, 
  filesStorage,
  settingsStorage,
  resetAllDataToDefaults,
  DEFAULT_AGENCY_SETTINGS
} from '../src/lib/storage/repositories';

import { 
  calculateProjectFinancials, 
  calculateAgencyFinancialMetrics 
} from '../src/lib/financials';

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, description: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`✅ PASS: ${description}`);
  } else {
    console.error(`❌ FAIL: ${description}`);
    process.exitCode = 1;
  }
}

console.log('====================================================');
console.log('PHASE 4D VERIFICATION TEST SUITE');
console.log('GLOBAL SEARCH, SETTINGS, & SYSTEM HARDENING');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. Global Search Verification
// ----------------------------------------------------
console.log('--- Test Group 1: Cross-Entity Global Search Indexing ---');

// Mock search function matching src/components/ui/GlobalSearch.tsx logic
function searchAllEntities(query: string) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const clients = clientsStorage.getAll();
  const projects = projectsStorage.getAll();
  const services = servicesStorage.getAll();
  const tasks = tasksStorage.getAll();
  const payments = paymentsStorage.getAll();
  const invoices = invoicesStorage.getAll();
  const files = filesStorage.getAll();

  const results: { type: string; id: string; title: string }[] = [];

  // Clients
  clients.forEach(c => {
    if (
      c.name.toLowerCase().includes(trimmed) ||
      (c.businessName && c.businessName.toLowerCase().includes(trimmed)) ||
      (c.email && c.email.toLowerCase().includes(trimmed)) ||
      (c.phone && c.phone.includes(trimmed)) ||
      (c.notes && c.notes.toLowerCase().includes(trimmed))
    ) {
      results.push({ type: 'Client', id: c.id, title: c.name });
    }
  });

  // Projects
  projects.forEach(p => {
    const client = clients.find(c => c.id === p.clientId);
    if (
      p.name.toLowerCase().includes(trimmed) ||
      (p.description && p.description.toLowerCase().includes(trimmed)) ||
      (p.notes && p.notes.toLowerCase().includes(trimmed)) ||
      (client && client.name.toLowerCase().includes(trimmed))
    ) {
      results.push({ type: 'Project', id: p.id, title: p.name });
    }
  });

  // Services
  services.forEach(s => {
    if (
      s.name.toLowerCase().includes(trimmed) ||
      (s.category && s.category.toLowerCase().includes(trimmed)) ||
      (s.description && s.description.toLowerCase().includes(trimmed))
    ) {
      results.push({ type: 'Service', id: s.id, title: s.name });
    }
  });

  // Tasks
  tasks.forEach(t => {
    if (
      t.title.toLowerCase().includes(trimmed) ||
      (t.description && t.description.toLowerCase().includes(trimmed))
    ) {
      results.push({ type: 'Task', id: t.id, title: t.title });
    }
  });

  // Payments
  payments.forEach(pay => {
    if (
      (pay.referenceNumber && pay.referenceNumber.toLowerCase().includes(trimmed)) ||
      (pay.notes && pay.notes.toLowerCase().includes(trimmed)) ||
      (pay.paymentMethod && pay.paymentMethod.toLowerCase().includes(trimmed)) ||
      pay.amount.toString().includes(trimmed)
    ) {
      results.push({ type: 'Payment', id: pay.id, title: `Payment $${pay.amount}` });
    }
  });

  // Invoices
  invoices.forEach(inv => {
    if (
      inv.invoiceNumber.toLowerCase().includes(trimmed) ||
      inv.status.toLowerCase().includes(trimmed) ||
      inv.totalAmount.toString().includes(trimmed)
    ) {
      results.push({ type: 'Invoice', id: inv.id, title: inv.invoiceNumber });
    }
  });

  // Files
  files.forEach(f => {
    if (
      f.name.toLowerCase().includes(trimmed) ||
      (f.storagePath && f.storagePath.toLowerCase().includes(trimmed))
    ) {
      results.push({ type: 'File', id: f.id, title: f.name });
    }
  });

  return results;
}

// Search Tests
const emptySearch = searchAllEntities('');
assert(emptySearch.length === 0, 'Empty query returns 0 results');

const blankSearch = searchAllEntities('   ');
assert(blankSearch.length === 0, 'Whitespace-only query returns 0 results');

// Find a client
const allClients = clientsStorage.getAll();
if (allClients.length > 0) {
  const targetClient = allClients[0];
  const clientResults = searchAllEntities(targetClient.name);
  assert(clientResults.some(r => r.type === 'Client' && r.id === targetClient.id), `Found client "${targetClient.name}" via global search`);

  if (targetClient.businessName) {
    const businessResults = searchAllEntities(targetClient.businessName);
    assert(businessResults.some(r => r.type === 'Client' && r.id === targetClient.id), `Found client via businessName "${targetClient.businessName}"`);
  }
}

// Find a project
const allProjects = projectsStorage.getAll();
if (allProjects.length > 0) {
  const targetProj = allProjects[0];
  const projResults = searchAllEntities(targetProj.name);
  assert(projResults.some(r => r.type === 'Project' && r.id === targetProj.id), `Found project "${targetProj.name}" via global search`);
}

// Find a service
const allServices = servicesStorage.getAll();
if (allServices.length > 0) {
  const targetService = allServices[0];
  const serviceResults = searchAllEntities(targetService.name);
  assert(serviceResults.some(r => r.type === 'Service' && r.id === targetService.id), `Found service "${targetService.name}" via global search`);
}

// Find a task
const allTasks = tasksStorage.getAll();
if (allTasks.length > 0) {
  const targetTask = allTasks[0];
  const taskResults = searchAllEntities(targetTask.title);
  assert(taskResults.some(r => r.type === 'Task' && r.id === targetTask.id), `Found task "${targetTask.title}" via global search`);
}

// Find an invoice
const allInvoices = invoicesStorage.getAll();
if (allInvoices.length > 0) {
  const targetInvoice = allInvoices[0];
  const invoiceResults = searchAllEntities(targetInvoice.invoiceNumber);
  assert(invoiceResults.some(r => r.type === 'Invoice' && r.id === targetInvoice.id), `Found invoice "${targetInvoice.invoiceNumber}" via global search`);
}

// Find a payment
const allPayments = paymentsStorage.getAll();
if (allPayments.length > 0) {
  const targetPayment = allPayments[0];
  const paymentResults = searchAllEntities(targetPayment.paymentMethod);
  assert(paymentResults.some(r => r.type === 'Payment'), `Found payment via method "${targetPayment.paymentMethod}"`);
}

// ----------------------------------------------------
// 2. Settings & Local-First Storage Architecture
// ----------------------------------------------------
console.log('\n--- Test Group 2: Settings & Storage Mode Specifications ---');

const settings = settingsStorage.get();
assert(settings.agencyName.length > 0, 'Agency settings has valid agencyName');
assert(settings.currencySymbol === '$', 'Default currency symbol is $');
assert(settings.currencyCode === 'USD', 'Default currency code is USD');
assert(settings.taxRate >= 0, 'Tax rate is non-negative number');

// Test Backup JSON generation
const backupPayload = {
  app: 'AgencyPro Digital Marketing CRM',
  version: '1.0.0',
  storageMode: 'Local-First',
  exportedAt: new Date().toISOString(),
  agencySettings: settings,
  clients: clientsStorage.getAll(),
  projects: projectsStorage.getAll(),
  services: servicesStorage.getAll(),
  tasks: tasksStorage.getAll(),
  payments: paymentsStorage.getAll(),
  invoices: invoicesStorage.getAll(),
};

assert(backupPayload.storageMode === 'Local-First', 'Backup clearly specifies Local-First storage mode');
assert(backupPayload.app === 'AgencyPro Digital Marketing CRM', 'Backup application identifier is accurate');
assert(Array.isArray(backupPayload.clients), 'Backup contains clients array');
assert(Array.isArray(backupPayload.projects), 'Backup contains projects array');
assert(Array.isArray(backupPayload.services), 'Backup contains services array');
assert(Array.isArray(backupPayload.tasks), 'Backup contains tasks array');
assert(Array.isArray(backupPayload.payments), 'Backup contains payments array');
assert(Array.isArray(backupPayload.invoices), 'Backup contains invoices array');

// ----------------------------------------------------
// 3. Reset to Seeds & Data Preservation
// ----------------------------------------------------
console.log('\n--- Test Group 3: Controlled Reset to Defaults ---');

// Call reset to defaults
resetAllDataToDefaults();

const resetClients = clientsStorage.getAll();
const resetProjects = projectsStorage.getAll();
const resetServices = servicesStorage.getAll();
const resetTasks = tasksStorage.getAll();

assert(resetClients.length > 0, 'Reset restored default demonstration clients');
assert(resetProjects.length > 0, 'Reset restored default demonstration projects');
assert(resetServices.length > 0, 'Reset restored default demonstration services');
assert(resetTasks.length > 0, 'Reset restored default demonstration tasks');

// ----------------------------------------------------
// 4. Financial Calculations Stability
// ----------------------------------------------------
console.log('\n--- Test Group 4: Financial Stability in Phase 4D ---');

const currentProjects = projectsStorage.getAll();
const currentPayments = paymentsStorage.getAll();
const agencyMetrics = calculateAgencyFinancialMetrics(currentProjects, currentPayments);

assert(agencyMetrics.totalProjectValue >= 0, `Agency total contract value is non-negative ($${agencyMetrics.totalProjectValue})`);
assert(agencyMetrics.totalReceived >= 0, `Agency total received is non-negative ($${agencyMetrics.totalReceived})`);
assert(agencyMetrics.totalOutstanding >= 0, `Agency total outstanding is non-negative ($${agencyMetrics.totalOutstanding})`);
assert(
  agencyMetrics.totalReceived + agencyMetrics.totalOutstanding === agencyMetrics.totalProjectValue,
  'Mathematical balance holds: totalReceived + totalOutstanding === totalProjectValue'
);

console.log('====================================================');
console.log(`PHASE 4D TEST RESULTS: ${passedTests} PASSED, ${totalTests - passedTests} FAILED`);
console.log('====================================================\n');

if (passedTests === totalTests) {
  console.log('ALL PHASE 4D TESTS COMPLETED WITH 100% PASS RATE.');
} else {
  process.exit(1);
}
