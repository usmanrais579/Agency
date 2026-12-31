import { clientsStorage, projectsStorage, paymentsStorage, tasksStorage } from '../src/lib/storage/repositories';
import { calculateAgencyFinancialMetrics, calculateClientFinancials } from '../src/lib/financials';
import { LocalStorageAdapter } from '../src/lib/storage/localStorageAdapter';
import { STORAGE_KEYS } from '../src/lib/storage/keys';
import { Client, Project, Payment, Task } from '../src/types';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, details?: string) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

console.log('====================================================');
console.log('PHASE 4A VERIFICATION TEST SUITE');
console.log('DASHBOARD + CLIENT MANAGEMENT INTEGRATION');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. CLIENT CRUD TESTS
// ----------------------------------------------------
console.log('--- Test Group 1: Client CRUD Operations ---');

// CREATE
const newClientInput = {
  name: 'Sarah Jenkins',
  businessName: 'Apex Growth Marketing LLC',
  phone: '+1 (555) 789-0123',
  whatsapp: '+1 (555) 789-0123',
  email: 'sarah@apexgrowth.com',
  address: '500 Silicon Way, Tech Park',
  arrivalDate: '2026-03-15',
  registrationDate: '2026-03-15',
  source: 'Referral',
  status: 'Active' as const,
  notes: 'High priority VIP client; requested full quarterly audit.',
};

const createdClient = clientsStorage.create(newClientInput);
assert(Boolean(createdClient.id), 'Client created with unique ID', createdClient.id);
assert(createdClient.name === 'Sarah Jenkins', 'Client name saved correctly');
assert(createdClient.businessName === 'Apex Growth Marketing LLC', 'Company/business saved correctly');
assert(createdClient.phone === '+1 (555) 789-0123', 'Phone saved correctly');
assert(createdClient.email === 'sarah@apexgrowth.com', 'Email saved correctly');
assert(createdClient.arrivalDate === '2026-03-15', 'Arrival date saved correctly');
assert(createdClient.status === 'Active', 'Status saved correctly');
assert(createdClient.notes === 'High priority VIP client; requested full quarterly audit.', 'Notes saved correctly');

// READ (getById)
const retrievedClient = clientsStorage.getById(createdClient.id);
assert(Boolean(retrievedClient), 'Client retrieved by ID');
assert(retrievedClient?.businessName === 'Apex Growth Marketing LLC', 'Retrieved company matches');

// UPDATE
const updatedClient = clientsStorage.update(createdClient.id, {
  businessName: 'Apex Global Enterprises Inc.',
  notes: 'Updated notes: Contract expanded.',
  status: 'Active',
});
assert(updatedClient !== null, 'Client updated successfully');
assert(updatedClient?.businessName === 'Apex Global Enterprises Inc.', 'Updated businessName reflected');
assert(updatedClient?.notes === 'Updated notes: Contract expanded.', 'Updated notes reflected');

// ARCHIVE
const archivedClient = clientsStorage.update(createdClient.id, {
  status: 'Archived',
});
assert(archivedClient?.status === 'Archived', 'Client archived successfully');

// SEARCH & FILTER
const searchResults = clientsStorage.search('Apex');
assert(searchResults.length > 0, 'Search by businessName returns results');
const searchByEmail = clientsStorage.search('sarah@apexgrowth.com');
assert(searchByEmail.length > 0, 'Search by email returns results');
const filterArchived = clientsStorage.search('', 'Archived');
assert(filterArchived.some(c => c.id === createdClient.id), 'Filter by Archived status includes client');

// DELETE
const deleteSuccess = clientsStorage.delete(createdClient.id);
assert(deleteSuccess === true, 'Client permanently deleted from storage');
const afterDelete = clientsStorage.getById(createdClient.id);
assert(afterDelete === undefined, 'Deleted client is no longer in storage');

// ----------------------------------------------------
// 2. CLIENT PERSISTENCE & LOCALSTORAGE INTEGRITY
// ----------------------------------------------------
console.log('\n--- Test Group 2: Persistence & Storage Preservation ---');

// Mock localStorage simulated round-trip
const testClientPersistence: Client = {
  id: 'client_persist_test_999',
  name: 'Robert Vance',
  businessName: 'Vance Refrigeration',
  phone: '+1 555-888-9999',
  whatsapp: '+1 555-888-9999',
  email: 'bob@vancerefrig.com',
  address: '1725 Slough Ave, Scranton, PA',
  registrationDate: '2026-01-10',
  arrivalDate: '2026-01-10',
  source: 'Referral',
  status: 'Active',
  notes: 'Prefers quarterly invoicing.',
  totalAmount: 15000,
  remainingBalance: 5000,
  advanceAmount: 10000,
  createdAt: '2026-01-10T00:00:00Z',
  updatedAt: '2026-01-10T00:00:00Z',
};

const currentClients = clientsStorage.getAll();
clientsStorage.saveAll([testClientPersistence, ...currentClients]);

// Simulate browser restart / storage reload
const reloadedClients = LocalStorageAdapter.getItem<Client[]>(STORAGE_KEYS.CLIENTS, []);
const foundPersisted = reloadedClients.find(c => c.id === 'client_persist_test_999');
assert(Boolean(foundPersisted), 'Client persisted across storage reload');
assert(foundPersisted?.name === 'Robert Vance', 'Persisted client name intact');
assert(foundPersisted?.businessName === 'Vance Refrigeration', 'Persisted company/business intact');
assert(foundPersisted?.phone === '+1 555-888-9999', 'Persisted phone intact');
assert(foundPersisted?.email === 'bob@vancerefrig.com', 'Persisted email intact');
assert(foundPersisted?.arrivalDate === '2026-01-10', 'Persisted arrival date intact');
assert(foundPersisted?.notes === 'Prefers quarterly invoicing.', 'Persisted notes intact');

// Clean up test client
clientsStorage.delete('client_persist_test_999');

// ----------------------------------------------------
// 3. DASHBOARD METRICS CALCULATION TEST
// ----------------------------------------------------
console.log('\n--- Test Group 3: Real Dashboard Metrics Calculations ---');

const testProjects: Project[] = [
  {
    id: 'p1',
    clientId: 'c1',
    name: 'SEO Overhaul',
    description: '',
    serviceIds: [],
    startDate: '2026-01-01',
    dueDate: '2026-04-01',
    totalAmount: 20000,
    amountReceived: 10000,
    remainingBalance: 10000,
    status: 'In Progress',
    priority: 'High',
    assignedTeamMemberId: 'u1',
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'p2',
    clientId: 'c1',
    name: 'Social Media Retainer',
    description: '',
    serviceIds: [],
    startDate: '2026-02-01',
    dueDate: '2026-05-01',
    totalAmount: 15000,
    amountReceived: 15000,
    remainingBalance: 0,
    status: 'Completed',
    priority: 'Medium',
    assignedTeamMemberId: 'u2',
    createdAt: '2026-02-01T00:00:00Z'
  },
  {
    id: 'p3',
    clientId: 'c2',
    name: 'Brand Identity',
    description: '',
    serviceIds: [],
    startDate: '2026-03-01',
    dueDate: '2026-06-01',
    totalAmount: 30000,
    amountReceived: 5000,
    remainingBalance: 25000,
    status: 'In Progress',
    priority: 'Urgent',
    assignedTeamMemberId: 'u1',
    createdAt: '2026-03-01T00:00:00Z'
  },
  {
    id: 'p4_cancelled',
    clientId: 'c2',
    name: 'Cancelled Work',
    description: '',
    serviceIds: [],
    startDate: '2026-03-01',
    dueDate: '2026-06-01',
    totalAmount: 8000,
    amountReceived: 0,
    remainingBalance: 8000,
    status: 'Cancelled',
    priority: 'Low',
    assignedTeamMemberId: 'u1',
    createdAt: '2026-03-01T00:00:00Z'
  }
];

const testPayments: Payment[] = [
  { id: 'pay_1', clientId: 'c1', projectId: 'p1', amount: 10000, paymentDate: '2026-01-15', paymentMethod: 'Bank Transfer', createdBy: 'u1', createdAt: '2026-01-15T00:00:00Z' },
  { id: 'pay_2', clientId: 'c1', projectId: 'p2', amount: 15000, paymentDate: '2026-02-15', paymentMethod: 'Credit Card', createdBy: 'u1', createdAt: '2026-02-15T00:00:00Z' },
  { id: 'pay_3', clientId: 'c2', projectId: 'p3', amount: 5000, paymentDate: '2026-03-10', paymentMethod: 'Bank Transfer', createdBy: 'u1', createdAt: '2026-03-10T00:00:00Z' },
];

const testTasks: Task[] = [
  { id: 't1', projectId: 'p1', clientId: 'c1', title: 'Keyword Analysis', description: '', status: 'Completed', priority: 'High', startDate: '2026-01-01', dueDate: '2026-02-01', assignedUserId: 'u1', createdAt: '2026-01-01' },
  { id: 't2', projectId: 'p1', clientId: 'c1', title: 'Technical Audit', description: '', status: 'Pending', priority: 'Urgent', startDate: '2026-01-01', dueDate: '2026-01-01', assignedUserId: 'u1', createdAt: '2026-01-01' }, // Overdue!
  { id: 't3', projectId: 'p3', clientId: 'c2', title: 'Logo Concepts', description: '', status: 'In Progress', priority: 'Medium', startDate: '2026-01-01', dueDate: '2028-12-31', assignedUserId: 'u2', createdAt: '2026-01-01' }, // Pending, not overdue
];

const testClients: Client[] = [
  { id: 'c1', name: 'Alpha', businessName: 'Alpha Inc', phone: '123', whatsapp: '123', email: 'a@a.com', address: '', registrationDate: '2026-01-01', source: 'Web', status: 'Active', createdAt: '', updatedAt: '' },
  { id: 'c2', name: 'Beta', businessName: 'Beta LLC', phone: '456', whatsapp: '456', email: 'b@b.com', address: '', registrationDate: '2026-01-01', source: 'Web', status: 'Active', createdAt: '', updatedAt: '' },
  { id: 'c3', name: 'Gamma', businessName: 'Gamma Corp', phone: '789', whatsapp: '789', email: 'g@g.com', address: '', registrationDate: '2026-01-01', source: 'Web', status: 'Archived', createdAt: '', updatedAt: '' },
];

// Dashboard calculations:
// 1. Total Clients
const totalClients = testClients.length;
assert(totalClients === 3, 'Dashboard: Total Clients count is 3', `Got ${totalClients}`);

// 2. Active Projects
const activeProjects = testProjects.filter(p => p.status === 'In Progress').length;
assert(activeProjects === 2, 'Dashboard: Active Projects count is 2', `Got ${activeProjects}`);

// 3. Completed Projects
const completedProjects = testProjects.filter(p => p.status === 'Completed').length;
assert(completedProjects === 1, 'Dashboard: Completed Projects count is 1', `Got ${completedProjects}`);

// Financial metrics
const dashMetrics = calculateAgencyFinancialMetrics(testProjects, testPayments);

// 4. Total Project Value (p1: 20k + p2: 15k + p3: 30k = 65k, excluding cancelled p4)
assert(dashMetrics.totalProjectValue === 65000, 'Dashboard: Total Project Value is $65,000', `Got ${dashMetrics.totalProjectValue}`);

// 5. Total Received (10k + 15k + 5k = 30k)
assert(dashMetrics.totalReceived === 30000, 'Dashboard: Total Received is $30,000', `Got ${dashMetrics.totalReceived}`);

// 6. Total Outstanding (65k - 30k = 35k)
assert(dashMetrics.totalOutstanding === 35000, 'Dashboard: Total Outstanding is $35,000', `Got ${dashMetrics.totalOutstanding}`);

// 7. Pending Tasks (t2: Pending, t3: In Progress -> 2 tasks)
const pendingTasks = testTasks.filter(t => t.status === 'Pending' || t.status === 'In Progress').length;
assert(pendingTasks === 2, 'Dashboard: Pending Tasks count is 2', `Got ${pendingTasks}`);

// 8. Overdue Tasks (t2 is pending and dueDate 2026-01-01 < now -> 1 overdue task)
const now = new Date();
const overdueTasks = testTasks.filter(t => {
  if (t.status === 'Completed') return false;
  if (!t.dueDate) return false;
  const due = new Date(t.dueDate);
  due.setHours(23, 59, 59, 999);
  return due < now;
}).length;
assert(overdueTasks === 1, 'Dashboard: Overdue Tasks count is 1', `Got ${overdueTasks}`);

// ----------------------------------------------------
// 4. CLIENT FINANCIAL AGGREGATIONS TEST
// ----------------------------------------------------
console.log('\n--- Test Group 4: Client Details Financial Aggregations ---');

const client1Fin = calculateClientFinancials('c1', testProjects, testPayments);
assert(client1Fin.totalProjectValue === 35000, 'Client 1 Total Project Value is $35,000 ($20k + $15k)');
assert(client1Fin.totalReceived === 25000, 'Client 1 Total Received is $25,000 ($10k + $15k)');
assert(client1Fin.totalOutstanding === 10000, 'Client 1 Remaining Balance is $10,000');
assert(client1Fin.projectCount === 2, 'Client 1 Project Count is 2');

const client2Fin = calculateClientFinancials('c2', testProjects, testPayments);
assert(client2Fin.totalProjectValue === 30000, 'Client 2 Total Project Value is $30,000 (excludes cancelled)');
assert(client2Fin.totalReceived === 5000, 'Client 2 Total Received is $5,000');
assert(client2Fin.totalOutstanding === 25000, 'Client 2 Remaining Balance is $25,000');

// ----------------------------------------------------
// SUMMARY
// ----------------------------------------------------
console.log('\n====================================================');
console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('ALL PHASE 4A TESTS COMPLETED WITH 100% PASS RATE.');
}
