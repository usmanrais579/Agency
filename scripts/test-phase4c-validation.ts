import { clientsStorage, projectsStorage, paymentsStorage, invoicesStorage, filesStorage } from '../src/lib/storage/repositories';
import { calculateProjectFinancials } from '../src/lib/financials';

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
console.log('PHASE 4C VERIFICATION TEST SUITE');
console.log('PAYMENTS, INVOICES, & FILES MANAGEMENT INTEGRATION');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. SETUP FIXTURES
// ----------------------------------------------------
const testClient = clientsStorage.create({
  name: 'Acme Growth Labs',
  businessName: 'Acme Growth Corp',
  email: 'finance@acmegrowth.com',
  phone: '+1-555-0199',
  whatsapp: '+1-555-0199',
  address: '100 Market St, San Francisco, CA',
  status: 'Active',
  registrationDate: '2026-01-15',
  arrivalDate: '2026-01-15',
  source: 'Referral',
  notes: 'Key retainer client for Q1/Q2',
});

const testProjectA = projectsStorage.create({
  clientId: testClient.id,
  name: 'Omnichannel Growth Strategy Q1',
  description: 'Full stack growth & CRO campaign',
  totalAmount: 20000,
  amountReceived: 0,
  remainingBalance: 20000,
  status: 'In Progress',
  priority: 'High',
  assignedTeamMemberId: 'u1',
  startDate: '2026-01-15',
  dueDate: '2026-04-15',
  serviceIds: [],
  notes: 'Contract value $20,000',
});

const testProjectB = projectsStorage.create({
  clientId: testClient.id,
  name: 'Conversion Funnel Redesign',
  description: 'Landing page overhaul and analytics',
  totalAmount: 15000,
  amountReceived: 0,
  remainingBalance: 15000,
  status: 'In Progress',
  priority: 'Medium',
  assignedTeamMemberId: 'u1',
  startDate: '2026-02-01',
  dueDate: '2026-05-01',
  serviceIds: [],
  notes: 'Contract value $15,000',
});

// ----------------------------------------------------
// 2. PAYMENTS MANAGEMENT TESTS
// ----------------------------------------------------
console.log('--- Test Group 1: Payments Management (CRUD & Financials) ---');

// Test 1: Create initial payment
const payment1 = paymentsStorage.create({
  clientId: testClient.id,
  projectId: testProjectA.id,
  amount: 8000,
  paymentDate: '2026-01-20',
  paymentMethod: 'Bank Transfer',
  referenceNumber: 'TXN-88291',
  notes: 'Deposit 40%',
  createdBy: 'u1',
});

assert(Boolean(payment1.id), 'Payment created with unique ID');
assert(payment1.amount === 8000, 'Payment amount stored accurately ($8,000)');
assert(payment1.paymentMethod === 'Bank Transfer', 'Payment method stored accurately');
assert(payment1.referenceNumber === 'TXN-88291', 'Transaction reference stored accurately');
assert(payment1.projectId === testProjectA.id, 'Payment linked to Project A');

// Test 2: Verify project financials after first payment
const allPayments = paymentsStorage.getAll();
let projectAFinancials = calculateProjectFinancials(testProjectA, allPayments);
assert(projectAFinancials.totalReceived === 8000, 'Project A total received is $8,000');
assert(projectAFinancials.remainingBalance === 12000, 'Project A remaining balance is $12,000');
assert(Math.round(projectAFinancials.paymentProgress) === 40, 'Project A payment progress is 40%');

// Test 3: Record second payment
const payment2 = paymentsStorage.create({
  clientId: testClient.id,
  projectId: testProjectA.id,
  amount: 5000,
  paymentDate: '2026-02-15',
  paymentMethod: 'Credit Card',
  referenceNumber: 'STRIPE-99120',
  notes: 'Milestone 1 completed',
  createdBy: 'u1',
});

projectAFinancials = calculateProjectFinancials(testProjectA, paymentsStorage.getAll());
assert(projectAFinancials.totalReceived === 13000, 'Project A total received updated to $13,000');
assert(projectAFinancials.remainingBalance === 7000, 'Project A remaining balance updated to $7,000');
assert(Math.round(projectAFinancials.paymentProgress) === 65, 'Project A payment progress is 65%');

// Test 4: Overpayment prevention calculation
const excessAmount = 8000; // Remaining is only 7000
const wouldOverpay = excessAmount > projectAFinancials.remainingBalance;
assert(wouldOverpay === true, 'Overpayment detected: $8,000 exceeds $7,000 balance');

// Test 5: Edit payment amount
const updatedPayment2 = paymentsStorage.update(payment2.id, {
  amount: 6000,
  notes: 'Milestone 1 + ad-hoc adjustment',
});
assert(updatedPayment2?.amount === 6000, 'Payment amount edited to $6,000');

projectAFinancials = calculateProjectFinancials(testProjectA, paymentsStorage.getAll());
assert(projectAFinancials.totalReceived === 14000, 'Project A total received updated to $14,000 after edit');
assert(projectAFinancials.remainingBalance === 6000, 'Project A remaining balance updated to $6,000 after edit');

// Test 6: Reassign payment to different project
const reassignedPayment = paymentsStorage.update(payment2.id, {
  projectId: testProjectB.id,
});
assert(reassignedPayment?.projectId === testProjectB.id, 'Payment 2 successfully reassigned to Project B');

// Verify Project A reduced by $6,000, and Project B increased by $6,000
projectAFinancials = calculateProjectFinancials(testProjectA, paymentsStorage.getAll());
assert(projectAFinancials.totalReceived === 8000, 'Project A total received decreased back to $8,000');
assert(projectAFinancials.remainingBalance === 12000, 'Project A remaining balance restored to $12,000');

let projectBFinancials = calculateProjectFinancials(testProjectB, paymentsStorage.getAll());
assert(projectBFinancials.totalReceived === 6000, 'Project B total received increased to $6,000');
assert(projectBFinancials.remainingBalance === 9000, 'Project B remaining balance is $9,000 ($15,000 - $6,000)');

// Test 7: Delete payment and check balance restoration
const deleteResult = paymentsStorage.delete(payment2.id);
assert(deleteResult === true, 'Payment 2 deleted successfully');
assert(paymentsStorage.getById(payment2.id) === undefined, 'Payment 2 is no longer in storage');

projectBFinancials = calculateProjectFinancials(testProjectB, paymentsStorage.getAll());
assert(projectBFinancials.totalReceived === 0, 'Project B total received restored to $0 after payment deletion');
assert(projectBFinancials.remainingBalance === 15000, 'Project B remaining balance restored to full $15,000');

// Test 8: Payments filtering
const paymentsByProject = paymentsStorage.getByProjectId(testProjectA.id);
assert(paymentsByProject.length === 1 && paymentsByProject[0].id === payment1.id, 'getByProjectId returns correct payments');

const paymentsByClient = paymentsStorage.getByClientId(testClient.id);
assert(paymentsByClient.some(p => p.id === payment1.id), 'getByClientId returns correct payments');

// ----------------------------------------------------
// 3. INVOICES MANAGEMENT TESTS
// ----------------------------------------------------
console.log('\n--- Test Group 2: Invoices Management (CRUD & Lifecycle) ---');

// Test 9: Create Invoice
const invoice1 = invoicesStorage.create({
  invoiceNumber: 'INV-2026-0042',
  clientId: testClient.id,
  projectId: testProjectA.id,
  items: [
    { id: 'item-1', description: 'Strategy Architecture & Funnel Audit', quantity: 1, unitPrice: 5000, total: 5000 },
    { id: 'item-2', description: 'Weekly Growth Sprints (Month 1)', quantity: 2, unitPrice: 2500, total: 5000 },
  ],
  totalAmount: 10000,
  paidAmount: 0,
  remainingAmount: 10000,
  issueDate: '2026-01-20',
  dueDate: '2026-02-05',
  status: 'Issued',
});

assert(Boolean(invoice1.id), 'Invoice created with unique ID');
assert(invoice1.invoiceNumber === 'INV-2026-0042', 'Invoice number stored accurately');
assert(invoice1.totalAmount === 10000, 'Invoice total amount stored accurately');
assert(invoice1.status === 'Issued', 'Invoice initial status is Issued');
assert(invoice1.items.length === 2, 'Invoice has 2 line items');

// Test 10: Read Invoice
const retrievedInvoice = invoicesStorage.getById(invoice1.id);
assert(Boolean(retrievedInvoice), 'Invoice retrieved by ID');
assert(retrievedInvoice?.totalAmount === 10000, 'Retrieved invoice total amount matches');

// Test 11: Edit Invoice
const updatedInvoice = invoicesStorage.update(invoice1.id, {
  status: 'Partially Paid',
  paidAmount: 5000,
  remainingAmount: 5000,
});
assert(updatedInvoice?.status === 'Partially Paid', 'Invoice status updated to Partially Paid');
assert(updatedInvoice?.remainingAmount === 5000, 'Invoice remaining amount updated');

// Test 12: Transition Invoice to Paid
const paidInvoice = invoicesStorage.update(invoice1.id, {
  status: 'Paid',
  paidAmount: 10000,
  remainingAmount: 0,
});
assert(paidInvoice?.status === 'Paid', 'Invoice status successfully transitioned to Paid');
assert(paidInvoice?.remainingAmount === 0, 'Paid invoice remaining amount is 0');

// Test 13: Invoices query by Client
const clientInvoices = invoicesStorage.getByClientId(testClient.id);
assert(clientInvoices.some(i => i.id === invoice1.id), 'getByClientId returns created invoice');

// Test 14: Delete Invoice
const deletedInvoiceResult = invoicesStorage.delete(invoice1.id);
assert(deletedInvoiceResult === true, 'Invoice deleted successfully');
assert(invoicesStorage.getById(invoice1.id) === undefined, 'Invoice no longer exists in storage');

// ----------------------------------------------------
// 4. FILES / MEDIA MANAGEMENT TESTS
// ----------------------------------------------------
console.log('\n--- Test Group 3: Files & Media Management ---');

// Test 15: Create File Asset metadata
const fileAsset1 = filesStorage.create({
  clientId: testClient.id,
  projectId: testProjectA.id,
  name: 'Acme_Brand_Identity_Guide.pdf',
  size: 2450000, // 2.45 MB
  type: 'application/pdf',
  url: 'blob:http://localhost:3000/mock-blob-1',
  storagePath: 'agency-files/acme_brand_guide.pdf',
  uploadedBy: 'u1',
});

assert(Boolean(fileAsset1.id), 'File asset created with ID');
assert(fileAsset1.name === 'Acme_Brand_Identity_Guide.pdf', 'File name saved correctly');
assert(fileAsset1.clientId === testClient.id, 'File linked to Client');
assert(fileAsset1.projectId === testProjectA.id, 'File linked to Project A');
assert(fileAsset1.size === 2450000, 'File size saved correctly');

// Test 16: Query files by Client
const clientFiles = filesStorage.getByClientId(testClient.id);
assert(clientFiles.some(f => f.id === fileAsset1.id), 'getByClientId retrieves uploaded file asset');

// Test 17: Query files by Project
const projectFiles = filesStorage.getByProjectId(testProjectA.id);
assert(projectFiles.some(f => f.id === fileAsset1.id), 'getByProjectId retrieves uploaded file asset');

// Test 18: Create second file without project
const fileAsset2 = filesStorage.create({
  clientId: testClient.id,
  name: 'Master_Contract_Signed.docx',
  size: 512000,
  type: 'application/msword',
  url: 'blob:http://localhost:3000/mock-blob-2',
  uploadedBy: 'u1',
});
assert(fileAsset2.projectId === undefined, 'General client asset can exist without project link');

// Test 19: Delete file
const deleteFileResult = filesStorage.delete(fileAsset1.id);
assert(deleteFileResult === true, 'File asset deleted successfully');
assert(filesStorage.getById(fileAsset1.id) === undefined, 'Deleted file no longer in storage');

// Clean up fixtures
filesStorage.delete(fileAsset2.id);
paymentsStorage.delete(payment1.id);
projectsStorage.delete(testProjectA.id);
projectsStorage.delete(testProjectB.id);
clientsStorage.delete(testClient.id);

console.log('\n====================================================');
console.log(`PHASE 4C TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('ALL PHASE 4C TESTS COMPLETED WITH 100% PASS RATE.');
}
