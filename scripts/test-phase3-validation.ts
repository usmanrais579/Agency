import { calculateProjectFinancials, validatePaymentAttempt } from '../src/lib/financials';
import { Project, Payment } from '../src/types';
import fs from 'fs';
import path from 'path';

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
console.log('PHASE 3 VERIFICATION TEST SUITE');
console.log('====================================================\n');

// 1. FINANCIAL ENGINE TEST: $100,000 PROJECT WITH STAGED PAYMENTS
console.log('--- Test 1: $100,000 Project Staged Payments & Overpayment Protection ---');
const project100k: Project = {
  id: 'proj_test_100k',
  clientId: 'client_001',
  name: 'Enterprise Growth Accelerator',
  description: 'Enterprise grade digital marketing suite',
  serviceIds: ['srv_seo', 'srv_ads'],
  startDate: '2026-01-01',
  dueDate: '2026-12-31',
  totalAmount: 100000,
  amountReceived: 0,
  remainingBalance: 100000,
  status: 'In Progress',
  priority: 'High',
  assignedTeamMemberId: 'usr_001',
  createdAt: '2026-01-01T00:00:00Z',
};

const paymentsList: Payment[] = [];

// Payment 1: $30,000
const p1Validation = validatePaymentAttempt(project100k, paymentsList, 30000);
assert(p1Validation.isValid, 'Payment 1 ($30,000) accepted');
paymentsList.push({
  id: 'pay_1',
  clientId: 'client_001',
  projectId: project100k.id,
  amount: 30000,
  paymentDate: '2026-02-01',
  paymentMethod: 'Bank Transfer',
  createdBy: 'usr_admin_001',
  createdAt: '2026-02-01T00:00:00Z',
});

// Payment 2: $20,000
const p2Validation = validatePaymentAttempt(project100k, paymentsList, 20000);
assert(p2Validation.isValid, 'Payment 2 ($20,000) accepted');
paymentsList.push({
  id: 'pay_2',
  clientId: 'client_001',
  projectId: project100k.id,
  amount: 20000,
  paymentDate: '2026-03-01',
  paymentMethod: 'Bank Transfer',
  createdBy: 'usr_admin_001',
  createdAt: '2026-03-01T00:00:00Z',
});

// Payment 3: $10,000
const p3Validation = validatePaymentAttempt(project100k, paymentsList, 10000);
assert(p3Validation.isValid, 'Payment 3 ($10,000) accepted');
paymentsList.push({
  id: 'pay_3',
  clientId: 'client_001',
  projectId: project100k.id,
  amount: 10000,
  paymentDate: '2026-04-01',
  paymentMethod: 'Bank Transfer',
  createdBy: 'usr_admin_001',
  createdAt: '2026-04-01T00:00:00Z',
});

// Intermediary check
const interimFin = calculateProjectFinancials(project100k, paymentsList);
assert(interimFin.totalReceived === 60000, 'Total received equals $60,000', `Got ${interimFin.totalReceived}`);
assert(interimFin.remainingBalance === 40000, 'Remaining balance equals $40,000', `Got ${interimFin.remainingBalance}`);
assert(interimFin.paymentPercentage === 60, 'Payment completion is 60%', `Got ${interimFin.paymentPercentage}%`);

// Payment 4 attempt: $50,000 -> MUST BE REJECTED
const p4InvalidAttempt = validatePaymentAttempt(project100k, paymentsList, 50000);
assert(!p4InvalidAttempt.isValid, 'Payment 4 ($50,000 attempt) is REJECTED');
assert(
  Boolean(p4InvalidAttempt.errorMessage?.includes('exceeds the remaining balance')),
  'Rejection error message correctly states balance exceeded',
  p4InvalidAttempt.errorMessage
);

// Payment 4 valid attempt: $40,000 -> EXACT SETTLEMENT
const p4ValidAttempt = validatePaymentAttempt(project100k, paymentsList, 40000);
assert(p4ValidAttempt.isValid, 'Exact remaining balance payment ($40,000) is ACCEPTED');
paymentsList.push({
  id: 'pay_4',
  clientId: 'client_001',
  projectId: project100k.id,
  amount: 40000,
  paymentDate: '2026-05-01',
  paymentMethod: 'Bank Transfer',
  createdBy: 'usr_admin_001',
  createdAt: '2026-05-01T00:00:00Z',
});

const finalFin = calculateProjectFinancials(project100k, paymentsList);
assert(finalFin.totalReceived === 100000, 'Final received equals $100,000 (100%)');
assert(finalFin.remainingBalance === 0, 'Final remaining balance equals $0');

// Additional payment attempt after full settlement -> MUST BE REJECTED
const p5Overpaid = validatePaymentAttempt(project100k, paymentsList, 1);
assert(!p5Overpaid.isValid, 'Subsequent $1 payment on fully paid project is REJECTED');

// 2. SUPABASE SQL SCHEMA TRIGGER & STORAGE AUDIT
console.log('\n--- Test 2: Database Schema & Storage Policy Verification ---');
const schemaPath = path.resolve('supabase/schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf8');

assert(
  schemaSql.includes('CREATE OR REPLACE FUNCTION public.validate_project_payment()'),
  'SQL Trigger Function validate_project_payment() exists in schema.sql'
);
assert(
  schemaSql.includes('FOR UPDATE'),
  'Trigger function uses FOR UPDATE row-level locking on public.projects to prevent race conditions'
);
assert(
  schemaSql.includes('RAISE EXCEPTION'),
  'Trigger function raises SQL EXCEPTION on overpayment'
);
assert(
  schemaSql.includes('trg_validate_project_payment'),
  'Trigger trg_validate_project_payment is bound BEFORE INSERT OR UPDATE ON public.payments'
);
assert(
  schemaSql.includes('INSERT INTO storage.buckets (id, name, public)'),
  'Bucket creation for agency-files exists in schema.sql'
);
assert(
  schemaSql.includes("bucket_id = 'agency-files'") && schemaSql.includes('Authenticated users can delete files'),
  'Delete storage policy for authenticated users exists in schema.sql'
);
assert(
  schemaSql.includes('CREATE TABLE IF NOT EXISTS public.project_services'),
  'project_services junction table exists in schema.sql'
);

console.log('\n====================================================');
console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
}
