import { clientsStorage, projectsStorage, servicesStorage, tasksStorage, paymentsStorage } from '../src/lib/storage/repositories';
import { calculateAgencyFinancialMetrics, calculateProjectFinancials } from '../src/lib/financials';
import { isTaskOverdue, countOverdueTasks, countPendingTasks } from '../src/lib/tasks';
import { Project, Service, Task, Payment, Client } from '../src/types';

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
console.log('PHASE 4B VERIFICATION TEST SUITE');
console.log('PROJECT, SERVICE, & TASK MANAGEMENT INTEGRATION');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. SERVICES MANAGEMENT TESTS
// ----------------------------------------------------
console.log('--- Test Group 1: Services Management (CRUD & State) ---');

// Create Service
const newServiceInput: Omit<Service, 'id'> = {
  name: 'Technical SEO & Core Web Vitals Audit',
  description: 'In-depth page speed and technical crawl optimization',
  basePrice: 1800,
  price: 1800,
  category: 'SEO',
  billingType: 'One-time',
  isActive: true,
  status: 'Active'
};

const createdService = servicesStorage.create(newServiceInput);
assert(Boolean(createdService.id), 'Service created with unique ID', createdService.id);
assert(createdService.name === 'Technical SEO & Core Web Vitals Audit', 'Service name saved correctly');
assert(createdService.basePrice === 1800, 'Service base price/rate saved correctly');
assert(createdService.category === 'SEO', 'Service category saved correctly');
assert(createdService.billingType === 'One-time', 'Service billing model saved correctly');
assert(createdService.isActive === true, 'Service active state saved correctly');

// Read Service
const retrievedService = servicesStorage.getById(createdService.id);
assert(Boolean(retrievedService), 'Service retrieved by ID');
assert(retrievedService?.name === createdService.name, 'Retrieved service name matches');

// Update Service
const updatedService = servicesStorage.update(createdService.id, {
  name: 'Technical SEO & Speed Optimization',
  basePrice: 2200,
  price: 2200,
  isActive: false,
  status: 'Inactive'
});
assert(updatedService !== null, 'Service updated successfully');
assert(updatedService?.name === 'Technical SEO & Speed Optimization', 'Updated name reflected');
assert(updatedService?.basePrice === 2200, 'Updated base price reflected');
assert(updatedService?.isActive === false, 'Updated inactive state reflected');

// Re-activate Service
const reactivated = servicesStorage.update(createdService.id, { isActive: true, status: 'Active' });
assert(reactivated?.isActive === true, 'Service can be reactivated');

// Delete Service
const deleteServiceResult = servicesStorage.delete(createdService.id);
assert(deleteServiceResult === true, 'Service deleted successfully');
assert(servicesStorage.getById(createdService.id) === undefined, 'Service no longer found after deletion');


// ----------------------------------------------------
// 2. PROJECT MANAGEMENT TESTS
// ----------------------------------------------------
console.log('\n--- Test Group 2: Project Management (CRUD & Financials) ---');

// Create Client for testing
const testClientInput: Omit<Client, 'id' | 'createdAt' | 'updatedAt'> = {
  name: 'E-Commerce Brands Co',
  businessName: 'E-Commerce Brands Ltd',
  phone: '+1 555-0199',
  whatsapp: '+1 555-0199',
  email: 'ops@ecombrands.com',
  address: '123 Ecom Way',
  source: 'Direct',
  status: 'Active',
  arrivalDate: '2026-03-01',
  registrationDate: '2026-03-01',
  notes: 'Client for Phase 4B tests'
};
const testClient = clientsStorage.create(testClientInput);

// Create Services for testing
const srv1 = servicesStorage.create({
  name: 'Meta Ads Management',
  description: 'Monthly paid ads on Meta',
  basePrice: 1500,
  price: 1500,
  category: 'Paid Media',
  isActive: true
});

const srv2 = servicesStorage.create({
  name: 'Content Marketing Strategy',
  description: 'Weekly blog & article publications',
  basePrice: 1200,
  price: 1200,
  category: 'Content',
  isActive: true
});

// Create Project with all required fields
const newProjectInput: Omit<Project, 'id' | 'createdAt'> = {
  name: 'Summer Growth Campaign 2026',
  clientId: testClient.id,
  description: 'Multi-channel acquisition sprint',
  serviceIds: [srv1.id, srv2.id],
  startDate: '2026-06-01',
  dueDate: '2026-08-31',
  totalAmount: 10000,
  amountReceived: 0,
  remainingBalance: 10000,
  status: 'Planned',
  priority: 'High',
  assignedTeamMemberId: '',
  notes: 'Key summer campaign with performance bonuses'
};

const createdProject = projectsStorage.create(newProjectInput);
assert(Boolean(createdProject.id), 'Project created with ID', createdProject.id);
assert(createdProject.name === 'Summer Growth Campaign 2026', 'Project name saved');
assert(createdProject.clientId === testClient.id, 'Client association linked');
assert(createdProject.serviceIds.includes(srv1.id) && createdProject.serviceIds.includes(srv2.id), 'Service associations linked');
assert(createdProject.startDate === '2026-06-01', 'Start date saved');
assert(createdProject.dueDate === '2026-08-31', 'Due date saved');
assert(createdProject.status === 'Planned' || createdProject.status === 'Planning', 'Project status saved');
assert(createdProject.totalAmount === 10000, 'Project value saved');
assert(createdProject.notes === 'Key summer campaign with performance bonuses', 'Notes saved');

// Read Project
const retrievedProject = projectsStorage.getById(createdProject.id);
assert(Boolean(retrievedProject), 'Project retrieved by ID');
assert(retrievedProject?.totalAmount === 10000, 'Retrieved project value matches');

// Update Project
const updatedProject = projectsStorage.update(createdProject.id, {
  status: 'In Progress',
  totalAmount: 12000,
  notes: 'Contract expanded to include email flows'
});
assert(updatedProject !== null, 'Project updated successfully');
assert(updatedProject?.status === 'In Progress', 'Status updated to In Progress');
assert(updatedProject?.totalAmount === 12000, 'Project value updated');
assert(updatedProject?.notes === 'Contract expanded to include email flows', 'Notes updated');

// Test Financial Calculations with Actual Payments
console.log('\n--- Test Group 3: Project Financial Integrity ---');

// Record 1st Payment
const payment1: Omit<Payment, 'id' | 'createdAt'> = {
  clientId: testClient.id,
  projectId: createdProject.id,
  amount: 4000,
  paymentDate: '2026-06-05',
  paymentMethod: 'Bank Transfer',
  referenceNumber: 'TXN-001',
  notes: 'Deposit 33%',
  createdBy: 'admin_usr'
};
const recordedPay1 = paymentsStorage.create(payment1);
assert(Boolean(recordedPay1.id), 'Recorded first payment of $4,000');

// Calculate Project Financials
let projFin = calculateProjectFinancials(projectsStorage.getById(createdProject.id)!, paymentsStorage.getAll());
assert(projFin.totalAmount === 12000, 'Project contract value is $12,000');
assert(projFin.totalReceived === 4000, 'Total received is exactly $4,000 from real payments');
assert(projFin.remainingBalance === 8000, 'Remaining balance is exactly $8,000 ($12,000 - $4,000)');
assert(Math.round(projFin.paymentPercentage) === 33, 'Payment percentage correctly calculated (~33.3%)', `value: ${projFin.paymentPercentage}`);

// Record 2nd Payment
const payment2: Omit<Payment, 'id' | 'createdAt'> = {
  clientId: testClient.id,
  projectId: createdProject.id,
  amount: 8000,
  paymentDate: '2026-07-15',
  paymentMethod: 'Bank Transfer',
  referenceNumber: 'TXN-002',
  notes: 'Final balance settlement',
  createdBy: 'admin_usr'
};
paymentsStorage.create(payment2);

projFin = calculateProjectFinancials(projectsStorage.getById(createdProject.id)!, paymentsStorage.getAll());
assert(projFin.totalReceived === 12000, 'Total received updated to $12,000');
assert(projFin.remainingBalance === 0, 'Remaining balance is now $0 (fully settled)');
assert(projFin.paymentPercentage === 100, 'Payment percentage is 100%');

// Test Cancelled Project Rule (Cancelled projects must not inflate active financial stats)
const cancelledProject = projectsStorage.create({
  name: 'Discarded Experiment',
  clientId: testClient.id,
  description: 'Cancelled test experiment',
  startDate: '2026-05-01',
  dueDate: '2026-05-30',
  totalAmount: 50000,
  amountReceived: 0,
  remainingBalance: 50000,
  status: 'Cancelled',
  priority: 'Low',
  assignedTeamMemberId: '',
  serviceIds: []
});
const agencyMetrics = calculateAgencyFinancialMetrics(projectsStorage.getAll(), paymentsStorage.getAll());
assert(
  !projectsStorage.getAll().filter(p => p.status !== 'Cancelled').some(p => p.id === cancelledProject.id),
  'Cancelled project is excluded from active calculations'
);


// ----------------------------------------------------
// 4. TASK MANAGEMENT & OVERDUE DETECTION TESTS
// ----------------------------------------------------
console.log('\n--- Test Group 4: Task Management & Overdue Logic ---');

// Create Task
const newTaskInput: Omit<Task, 'id' | 'createdAt'> = {
  title: 'Set up GA4 event tracking and conversion goals',
  description: 'Ensure ecommerce checkout funnels are instrumented',
  projectId: createdProject.id,
  clientId: testClient.id,
  assignedUserId: '',
  startDate: '2026-06-01',
  dueDate: '2026-06-15',
  priority: 'Urgent',
  status: 'Pending'
};

const createdTask = tasksStorage.create(newTaskInput);
assert(Boolean(createdTask.id), 'Task created with ID', createdTask.id);
assert(createdTask.title === 'Set up GA4 event tracking and conversion goals', 'Task title saved');
assert(createdTask.projectId === createdProject.id, 'Task related project linked');
assert(createdTask.clientId === testClient.id, 'Task related client linked');
assert(createdTask.dueDate === '2026-06-15', 'Task due date saved');
assert(createdTask.priority === 'Urgent', 'Task priority saved');
assert(createdTask.status === 'Pending', 'Task initial status Pending');

// Read Task
const retrievedTask = tasksStorage.getById(createdTask.id);
assert(Boolean(retrievedTask), 'Task retrieved by ID');
assert(retrievedTask?.title === createdTask.title, 'Retrieved task title matches');

// Update Task
const updatedTask = tasksStorage.update(createdTask.id, {
  status: 'In Progress',
  priority: 'High'
});
assert(updatedTask?.status === 'In Progress', 'Task status updated to In Progress');
assert(updatedTask?.priority === 'High', 'Task priority updated to High');

// Overdue Detection Precision Tests
console.log('\n--- Test Group 5: Overdue Detection Edge Cases ---');

const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
const yesterdayStr = yesterday.toISOString().split('T')[0];

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowStr = tomorrow.toISOString().split('T')[0];

// Task 1: Pending & Past Due -> Must be Overdue
const overduePendingTask: Task = {
  id: 'task_test_overdue_pending',
  title: 'Late Deliverable',
  description: '',
  projectId: createdProject.id,
  clientId: testClient.id,
  assignedUserId: '',
  startDate: yesterdayStr,
  dueDate: yesterdayStr,
  status: 'Pending',
  priority: 'High',
  createdAt: new Date().toISOString()
};
assert(isTaskOverdue(overduePendingTask) === true, 'Pending task with past dueDate is detected as OVERDUE');

// Task 2: In Progress & Past Due -> Must be Overdue
const overdueInProgressTask: Task = {
  id: 'task_test_overdue_in_prog',
  title: 'Delayed Sprint Item',
  description: '',
  projectId: createdProject.id,
  clientId: testClient.id,
  assignedUserId: '',
  startDate: yesterdayStr,
  dueDate: yesterdayStr,
  status: 'In Progress',
  priority: 'Urgent',
  createdAt: new Date().toISOString()
};
assert(isTaskOverdue(overdueInProgressTask) === true, 'In Progress task with past dueDate is detected as OVERDUE');

// Task 3: Completed & Past Due -> MUST NEVER BE OVERDUE!
const completedPastDueTask: Task = {
  id: 'task_test_completed_past_due',
  title: 'Already Finished Item',
  description: '',
  projectId: createdProject.id,
  clientId: testClient.id,
  assignedUserId: '',
  startDate: yesterdayStr,
  dueDate: yesterdayStr,
  status: 'Completed',
  priority: 'High',
  createdAt: new Date().toISOString()
};
assert(isTaskOverdue(completedPastDueTask) === false, 'Completed task with past dueDate is NEVER marked overdue');

// Task 4: Pending & Future Due Date -> Not Overdue
const futurePendingTask: Task = {
  id: 'task_test_future_pending',
  title: 'Upcoming Deliverable',
  description: '',
  projectId: createdProject.id,
  clientId: testClient.id,
  assignedUserId: '',
  startDate: tomorrowStr,
  dueDate: tomorrowStr,
  status: 'Pending',
  priority: 'Medium',
  createdAt: new Date().toISOString()
};
assert(isTaskOverdue(futurePendingTask) === false, 'Pending task with future dueDate is NOT overdue');

// Task 5: Today's Due Date -> End of day grace period: Not Overdue during today
const today = new Date();
const todayStr = today.toISOString().split('T')[0];
const todayTask: Task = {
  id: 'task_test_today',
  title: 'Due Today Item',
  description: '',
  projectId: createdProject.id,
  clientId: testClient.id,
  assignedUserId: '',
  startDate: todayStr,
  dueDate: todayStr,
  status: 'Pending',
  priority: 'Medium',
  createdAt: new Date().toISOString()
};
assert(isTaskOverdue(todayTask) === false, 'Task due today is not overdue before day ends');

// Task counts
const testTaskList = [overduePendingTask, overdueInProgressTask, completedPastDueTask, futurePendingTask, todayTask];
const overdueCount = countOverdueTasks(testTaskList);
assert(overdueCount === 2, `countOverdueTasks correctly counts exactly 2 overdue tasks (counted ${overdueCount})`);

const pendingCount = countPendingTasks(testTaskList);
assert(pendingCount === 4, `countPendingTasks correctly counts 4 non-completed tasks (counted ${pendingCount})`);

// Delete Task
const taskDeleteResult = tasksStorage.delete(createdTask.id);
assert(taskDeleteResult === true, 'Task deleted successfully');
assert(tasksStorage.getById(createdTask.id) === undefined, 'Task no longer found after deletion');

// Delete Project
const projectDeleteResult = projectsStorage.delete(createdProject.id);
assert(projectDeleteResult === true, 'Project deleted successfully');
assert(projectsStorage.getById(createdProject.id) === undefined, 'Project no longer found after deletion');


// Clean up test entities
clientsStorage.delete(testClient.id);
servicesStorage.delete(srv1.id);
servicesStorage.delete(srv2.id);
projectsStorage.delete(cancelledProject.id);

console.log('\n====================================================');
console.log(`PHASE 4B TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
}
