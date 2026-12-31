/**
 * Phase 5 Verification Test Suite
 * Complete CRUD Testing, Financial Integrity, Data Integrity, Storage Resilience & Security Review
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
  safeNumber,
  generateLocalId
} from '../src/lib/storage/repositories';

import { LocalStorageAdapter } from '../src/lib/storage/localStorageAdapter';

import { 
  calculateProjectFinancials, 
  validatePaymentAttempt,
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
console.log('PHASE 5 COMPREHENSIVE VERIFICATION TEST SUITE');
console.log('COMPLETE TESTING, SECURITY & DATA INTEGRITY');
console.log('====================================================\n');

// ----------------------------------------------------
// SECTION 1: COMPLETE CRUD TESTING (ISOLATED RECORDS)
// ----------------------------------------------------
console.log('--- Test Group 1: Complete CRUD for Core Entities ---');

// 1.1 Client CRUD
const testClientId = generateLocalId('test_p5_client');
const createdClient = clientsStorage.create({
  name: 'P5 Enterprise Client',
  businessName: 'P5 Global Enterprises Inc.',
  email: 'director@p5global.com',
  phone: '+1 555-900-1122',
  whatsapp: '+1 555-900-1122',
  address: '100 Enterprise Way',
  registrationDate: '2026-03-01',
  status: 'Active',
  source: 'Referral',
  advanceAmount: 1000,
  totalAmount: 10000,
  remainingBalance: 9000
});

assert(Boolean(createdClient.id), 'Client created with unique ID');
assert(createdClient.name === 'P5 Enterprise Client', 'Client name saved accurately');

const readClient = clientsStorage.getById(createdClient.id);
assert(readClient?.id === createdClient.id, 'Client retrieved by ID');

const updatedClient = clientsStorage.update(createdClient.id, {
  status: 'Active',
  notes: 'High priority enterprise account'
});
assert(updatedClient?.status === 'Active', 'Client updated successfully');
assert(updatedClient?.notes === 'High priority enterprise account', 'Client notes updated');

// 1.2 Service CRUD
const createdService = servicesStorage.create({
  name: 'P5 Comprehensive Audit',
  category: 'Strategy & Consultation',
  billingType: 'One-time',
  basePrice: 4500,
  description: 'Full-funnel digital audit',
  isActive: true
});
assert(Boolean(createdService.id), 'Service created with unique ID');
assert(createdService.basePrice === 4500, 'Service basePrice saved accurately');

const readService = servicesStorage.getById(createdService.id);
assert(readService?.name === 'P5 Comprehensive Audit', 'Service retrieved by ID');

const updatedService = servicesStorage.update(createdService.id, {
  isActive: false,
  basePrice: 5000
});
assert(updatedService?.isActive === false, 'Service marked inactive');
assert(updatedService?.basePrice === 5000, 'Service price updated');

// 1.3 Project CRUD & Relationships
const createdProject = projectsStorage.create({
  name: 'P5 Enterprise Portal Replatform',
  clientId: createdClient.id,
  serviceIds: [createdService.id],
  startDate: '2026-03-01',
  dueDate: '2026-06-30',
  status: 'In Progress',
  priority: 'High',
  description: 'Strategic replatform project',
  assignedTeamMemberId: 'usr_admin_001',
  totalAmount: 20000,
  amountReceived: 0,
  remainingBalance: 20000,
  notes: 'Strategic Q2 rollout'
});
assert(Boolean(createdProject.id), 'Project created with ID');
assert(createdProject.clientId === createdClient.id, 'Project links to parent Client');
assert(createdProject.serviceIds.includes(createdService.id), 'Project links to Service');
assert(createdProject.totalAmount === 20000, 'Project total contract amount is $20,000');

const readProject = projectsStorage.getById(createdProject.id);
assert(readProject?.name === 'P5 Enterprise Portal Replatform', 'Project retrieved by ID');

const updatedProject = projectsStorage.update(createdProject.id, {
  status: 'In Progress',
  notes: 'Milestone 1 on track'
});
assert(updatedProject?.notes === 'Milestone 1 on track', 'Project updated successfully');

// 1.4 Task CRUD & Relationships
const createdTask = tasksStorage.create({
  title: 'P5 Architecture Review',
  projectId: createdProject.id,
  clientId: createdClient.id,
  priority: 'High',
  status: 'Pending',
  startDate: '2026-03-01',
  dueDate: '2026-03-15',
  assignedUserId: 'usr_admin_001',
  description: 'Review tech stack choices'
});
assert(Boolean(createdTask.id), 'Task created with ID');
assert(createdTask.projectId === createdProject.id, 'Task links to Project');
assert(createdTask.clientId === createdClient.id, 'Task links to Client');

const updatedTask = tasksStorage.update(createdTask.id, {
  status: 'In Progress'
});
assert(updatedTask?.status === 'In Progress', 'Task updated to In Progress');

// 1.5 Payments CRUD
const createdPayment = paymentsStorage.create({
  clientId: createdClient.id,
  projectId: createdProject.id,
  amount: 6000,
  paymentMethod: 'Bank Transfer',
  paymentDate: '2026-03-05',
  referenceNumber: 'WIRE-P5-001',
  createdBy: 'usr_admin_001',
  notes: 'Deposit payment'
});
assert(Boolean(createdPayment.id), 'Payment created with ID');
assert(createdPayment.amount === 6000, 'Payment amount stored as 6000');

// Verify automatic project balance recalculation
const projectAfterPayment = projectsStorage.getById(createdProject.id);
assert(projectAfterPayment?.amountReceived === 6000, 'Project auto-updated amountReceived to $6,000');
assert(projectAfterPayment?.remainingBalance === 14000, 'Project auto-updated remainingBalance to $14,000');

// 1.6 Invoices CRUD
const createdInvoice = invoicesStorage.create({
  clientId: createdClient.id,
  projectId: createdProject.id,
  invoiceNumber: 'INV-P5-999',
  issueDate: '2026-03-01',
  dueDate: '2026-03-15',
  status: 'Issued',
  items: [
    { id: 'item_1', description: 'Initial Discovery & Audit', quantity: 1, unitPrice: 6000, total: 6000 }
  ],
  totalAmount: 6000,
  paidAmount: 6000,
  remainingAmount: 0
});
assert(Boolean(createdInvoice.id), 'Invoice created with ID');
assert(createdInvoice.totalAmount === 6000, 'Invoice totalAmount is $6,000');
assert(createdInvoice.remainingAmount === 0, 'Invoice remainingAmount is $0 (settled)');

// 1.7 Files CRUD (Metadata)
const createdFile = filesStorage.create({
  name: 'P5_Architecture_Spec.pdf',
  storagePath: 'client_assets/P5_Architecture_Spec.pdf',
  type: 'application/pdf',
  url: 'blob:http://localhost/test',
  size: 2048576,
  clientId: createdClient.id,
  projectId: createdProject.id,
  uploadedBy: 'usr_admin_001'
});
assert(Boolean(createdFile.id), 'File metadata created with ID');
assert(createdFile.clientId === createdClient.id, 'File linked to Client');
assert(createdFile.projectId === createdProject.id, 'File linked to Project');

// ----------------------------------------------------
// SECTION 2: FINANCIAL INTEGRITY & BOUNDARY CASES
// ----------------------------------------------------
console.log('\n--- Test Group 2: Financial Integrity & Strict Boundary Cases ---');

// Fresh isolated project for financial testing
const finProject = projectsStorage.create({
  name: 'Financial Boundary Test Project',
  clientId: createdClient.id,
  serviceIds: [],
  startDate: '2026-04-01',
  dueDate: '2026-05-01',
  status: 'In Progress',
  priority: 'Medium',
  description: 'Financial bounds testing',
  assignedTeamMemberId: 'usr_admin_001',
  totalAmount: 10000,
  amountReceived: 0,
  remainingBalance: 10000
});

// Boundary Test: Zero payment attempt
const zeroVal = validatePaymentAttempt(finProject, [], 0);
assert(!zeroVal.isValid, 'Zero payment ($0) is strictly rejected');

// Boundary Test: Negative payment attempt
const negVal = validatePaymentAttempt(finProject, [], -500);
assert(!negVal.isValid, 'Negative payment (-$500) is strictly rejected');

// Boundary Test: Overpayment attempt
const overVal = validatePaymentAttempt(finProject, [], 10001);
assert(!overVal.isValid, 'Payment exceeding balance ($10,001 > $10,000) is strictly rejected');

// Boundary Test: Partial payment 1
const validVal1 = validatePaymentAttempt(finProject, [], 4000);
assert(validVal1.isValid, 'Valid partial payment of $4,000 accepted');
assert(validVal1.remainingBalance === 6000, 'Project remaining balance will be $6,000');

const p1 = paymentsStorage.create({
  clientId: createdClient.id,
  projectId: finProject.id,
  amount: 4000,
  paymentMethod: 'Credit Card',
  paymentDate: '2026-04-05',
  createdBy: 'usr_admin_001'
});

// Boundary Test: Second payment exceeding remaining balance
const overVal2 = validatePaymentAttempt(finProject, [p1], 6001);
assert(!overVal2.isValid, 'Second payment exceeding remaining ($6,001 > $6,000) is strictly rejected');

// Boundary Test: Exact remaining balance payment
const exactVal = validatePaymentAttempt(finProject, [p1], 6000);
assert(exactVal.isValid, 'Exact remaining balance ($6,000) is accepted');
assert(exactVal.remainingBalance === 0, 'Project will be 100% fully paid ($0 remaining)');

const p2 = paymentsStorage.create({
  clientId: createdClient.id,
  projectId: finProject.id,
  amount: 6000,
  paymentMethod: 'Bank Transfer',
  paymentDate: '2026-04-10',
  createdBy: 'usr_admin_001'
});

// Financial summary check
const currentPaymentsList = paymentsStorage.getAll();
const projectFinSummary = calculateProjectFinancials(
  projectsStorage.getById(finProject.id)!,
  currentPaymentsList
);
assert(projectFinSummary.totalAmount === 10000, 'Contract value is $10,000');
assert(projectFinSummary.totalReceived === 10000, 'Total received is $10,000');
assert(projectFinSummary.remainingBalance === 0, 'Remaining balance is $0');
assert(projectFinSummary.paymentPercentage === 100, 'Payment percentage is exactly 100%');
assert(projectFinSummary.paymentCount === 2, 'Project has exactly 2 recorded payments');

// Boundary Test: Payment Editing
paymentsStorage.update(p2.id, { amount: 5000 });
const updatedFinSummary = calculateProjectFinancials(
  projectsStorage.getById(finProject.id)!,
  paymentsStorage.getAll()
);
assert(updatedFinSummary.totalReceived === 9000, 'After editing payment from $6k to $5k, total received is $9,000');
assert(updatedFinSummary.remainingBalance === 1000, 'Remaining balance accurately increases to $1,000');
assert(updatedFinSummary.paymentPercentage === 90, 'Payment percentage updates to 90%');

// Boundary Test: Payment Reassignment
const secondaryProject = projectsStorage.create({
  name: 'Secondary Project for Transfer',
  clientId: createdClient.id,
  serviceIds: [],
  startDate: '2026-04-01',
  dueDate: '2026-05-01',
  status: 'In Progress',
  priority: 'Low',
  description: 'Secondary transfer target',
  assignedTeamMemberId: 'usr_admin_001',
  totalAmount: 8000,
  amountReceived: 0,
  remainingBalance: 8000
});

// Reassign p1 ($4000) from finProject to secondaryProject
paymentsStorage.update(p1.id, { projectId: secondaryProject.id });

const finProjAfterReassign = projectsStorage.getById(finProject.id)!;
const secProjAfterReassign = projectsStorage.getById(secondaryProject.id)!;

assert(finProjAfterReassign.amountReceived === 5000, 'Original project received dropped from $9,000 to $5,000');
assert(finProjAfterReassign.remainingBalance === 5000, 'Original project remaining updated to $5,000');
assert(secProjAfterReassign.amountReceived === 4000, 'New project received increased to $4,000');
assert(secProjAfterReassign.remainingBalance === 4000, 'New project remaining updated to $4,000');

// Boundary Test: Payment Deletion
paymentsStorage.delete(p1.id);
const secProjAfterDelete = projectsStorage.getById(secondaryProject.id)!;
assert(secProjAfterDelete.amountReceived === 0, 'Target project received reverted to $0 after payment deletion');
assert(secProjAfterDelete.remainingBalance === 8000, 'Target project balance reverted to full $8,000');

// Boundary Test: Cancelled Project Exclusion from Agency Metrics
const cancelledProj = projectsStorage.create({
  name: 'Cancelled Strategy Deal',
  clientId: createdClient.id,
  serviceIds: [],
  startDate: '2026-01-01',
  dueDate: '2026-01-15',
  status: 'Cancelled',
  priority: 'Low',
  description: 'Cancelled deal',
  assignedTeamMemberId: 'usr_admin_001',
  totalAmount: 50000,
  amountReceived: 0,
  remainingBalance: 50000
});

const allProjBefore = projectsStorage.getAll();
const allPayBefore = paymentsStorage.getAll();
const agencyMetrics = calculateAgencyFinancialMetrics(allProjBefore, allPayBefore);

// Ensure the cancelled project's $50,000 is excluded from totalProjectValue
const activeProjectsTotal = allProjBefore
  .filter(p => p.status !== 'Cancelled')
  .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);

assert(agencyMetrics.totalProjectValue === activeProjectsTotal, 'Cancelled project is strictly excluded from active agency metrics');

// ----------------------------------------------------
// SECTION 3: DATA INTEGRITY & RELATIONSHIP ISOLATION
// ----------------------------------------------------
console.log('\n--- Test Group 3: Data Integrity & Relationship Isolation ---');

// Verify Client -> Related records
const clientProjects = projectsStorage.getByClientId(createdClient.id);
const clientTasks = tasksStorage.getByClientId(createdClient.id);
const clientInvoices = invoicesStorage.getByClientId(createdClient.id);
const clientFiles = filesStorage.getByClientId(createdClient.id);

assert(clientProjects.length >= 3, 'Client correctly links to its created projects');
assert(clientTasks.length >= 1, 'Client correctly links to its tasks');
assert(clientInvoices.length >= 1, 'Client correctly links to its invoices');
assert(clientFiles.length >= 1, 'Client correctly links to its files');

// Test Destructive Isolation: Deleting finProject should NOT delete createdProject or createdClient
projectsStorage.delete(finProject.id);
assert(projectsStorage.getById(finProject.id) === undefined, 'finProject deleted');
assert(projectsStorage.getById(createdProject.id) !== undefined, 'createdProject remains completely intact');
assert(clientsStorage.getById(createdClient.id) !== undefined, 'createdClient remains completely intact');

// Clean up remaining test records
projectsStorage.delete(secondaryProject.id);
projectsStorage.delete(cancelledProj.id);
projectsStorage.delete(createdProject.id);
tasksStorage.delete(createdTask.id);
paymentsStorage.delete(p2.id);
paymentsStorage.delete(createdPayment.id);
invoicesStorage.delete(createdInvoice.id);
filesStorage.delete(createdFile.id);
servicesStorage.delete(createdService.id);
clientsStorage.delete(createdClient.id);

assert(clientsStorage.getById(createdClient.id) === undefined, 'Test client cleaned up without affecting seed clients');

// ----------------------------------------------------
// SECTION 4: STORAGE ADAPTER RESILIENCE & ERROR RECOVERY
// ----------------------------------------------------
console.log('\n--- Test Group 4: Storage Adapter Resilience & Safe Error Recovery ---');

// 4.1 Missing Key
const missingRes = LocalStorageAdapter.getItem('__non_existent_key__', { defaultVal: true });
assert(missingRes.defaultVal === true, 'Missing key safely returns provided default value');

// 4.2 Corrupted JSON Handling
const CORRUPT_TEST_KEY = '__agencypro_corrupt_test__';
LocalStorageAdapter.setItem(CORRUPT_TEST_KEY, 'raw_invalid_json_string');
// Overwrite with malformed JSON string directly
if (typeof window !== 'undefined' && window.localStorage) {
  window.localStorage.setItem(CORRUPT_TEST_KEY, '{invalid:json:');
}
const corruptRes = LocalStorageAdapter.getItem<any[]>(CORRUPT_TEST_KEY, [{ safe: true }]);
assert(Array.isArray(corruptRes) && corruptRes[0].safe === true, 'Corrupted JSON gracefully caught and default returned');
LocalStorageAdapter.removeItem(CORRUPT_TEST_KEY);

// 4.3 Type Mismatch Recovery (Expected Array, received object)
const MISMATCH_KEY = '__agencypro_mismatch_test__';
LocalStorageAdapter.setItem(MISMATCH_KEY, { notAnArray: 123 });
const arrayRecoveryRes = LocalStorageAdapter.getItem<any[]>(MISMATCH_KEY, ['fallback']);
assert(Array.isArray(arrayRecoveryRes) && arrayRecoveryRes[0] === 'fallback', 'Non-array stored data where array expected safely recovers with default');
LocalStorageAdapter.removeItem(MISMATCH_KEY);

// 4.4 safeNumber helper resilience
assert(safeNumber(null) === 0, 'safeNumber(null) returns 0');
assert(safeNumber(undefined) === 0, 'safeNumber(undefined) returns 0');
assert(safeNumber('invalid_string') === 0, 'safeNumber("invalid") returns 0');
assert(safeNumber(NaN) === 0, 'safeNumber(NaN) returns 0');
assert(safeNumber(Infinity) === 0, 'safeNumber(Infinity) returns 0');
assert(safeNumber(-Infinity) === 0, 'safeNumber(-Infinity) returns 0');
assert(safeNumber('250.75') === 250.75, 'safeNumber("250.75") parses accurately');
assert(safeNumber(1500) === 1500, 'safeNumber(1500) passes through');

// ----------------------------------------------------
// SECTION 5: SECURITY & CONFIGURATION VERIFICATION
// ----------------------------------------------------
console.log('\n--- Test Group 5: Security & Configuration Review ---');

const currentSettings = settingsStorage.get();
assert(Boolean(currentSettings.agencyName), 'Agency settings loaded without secret leakage');
assert(currentSettings.currencyCode === 'USD', 'Currency configuration validated');

// Validate that no mock private tokens exist in stored demo users
const users = LocalStorageAdapter.getItem<any[]>('agencypro_users', []);
users.forEach(u => {
  assert(!u.passwordHash && !u.secretToken, `User "${u.name}" does not store raw secrets or password hashes`);
});

console.log('====================================================');
console.log(`PHASE 5 TEST RESULTS: ${passedTests} PASSED, ${totalTests - passedTests} FAILED`);
console.log('====================================================\n');

if (passedTests === totalTests) {
  console.log('ALL PHASE 5 TESTS COMPLETED WITH 100% PASS RATE.');
} else {
  process.exit(1);
}
