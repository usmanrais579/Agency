import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Users, Briefcase, CreditCard, Clock, Activity, CheckSquare, AlertCircle, Plus, Calendar, DollarSign, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useAppContext } from '@/store/AppContext';
import { calculateAgencyFinancialMetrics } from '@/lib/financials';
import { countOverdueTasks } from '@/lib/tasks';

export function Dashboard() {
  const navigate = useNavigate();
  const { clients, projects, payments, tasks, activityLogs, followUps } = useAppContext();

  const metrics = useMemo(() => {
    return calculateAgencyFinancialMetrics(projects, payments);
  }, [projects, payments]);

  const totalClients = clients.length;
  const activeClients = clients.filter(c => c.status === 'Active').length;
  const activeProjects = projects.filter(p => p.status === 'In Progress').length;
  const completedProjects = projects.filter(p => p.status === 'Completed').length;
  const totalProjectValue = metrics.totalProjectValue;
  const totalReceived = metrics.totalReceived;
  const totalOutstanding = metrics.totalOutstanding;
  const pendingTasks = tasks.filter(t => t.status === 'Pending' || t.status === 'In Progress').length;
  const overdueTasks = countOverdueTasks(tasks);

  const pendingFollowUps = followUps.filter(f => f.status === 'Pending');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader 
          title="Executive Dashboard" 
          description="Real-time agency operations, financial performance, and active client pipeline."
        />
        
        {/* Quick Action Navigation Buttons */}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => navigate('/clients')}>
            <Users className="h-4 w-4 mr-1.5" /> + Client
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/payments')}>
            <CreditCard className="h-4 w-4 mr-1.5" /> + Payment
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/projects')}>
            <Briefcase className="h-4 w-4 mr-1.5" /> + Project
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/invoices')}>
            + Invoice
          </Button>
        </div>
      </div>

      {/* Primary KPI Stats Grid - 8 Required Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Clients"
          value={totalClients}
          icon={Users}
          description={`${activeClients} active clients`}
        />
        <StatCard
          title="Active Projects"
          value={activeProjects}
          icon={Briefcase}
          description="Currently in progress"
        />
        <StatCard
          title="Completed Projects"
          value={completedProjects}
          icon={CheckCircle2}
          description="Successfully delivered"
        />
        <StatCard
          title="Total Project Value"
          value={`$${totalProjectValue.toLocaleString()}`}
          icon={DollarSign}
          description="Across all client projects"
        />
        <StatCard
          title="Total Received"
          value={`$${totalReceived.toLocaleString()}`}
          icon={CreditCard}
          trend="up"
          trendValue={`${metrics.collectionRate}%`}
          description="collection efficiency"
        />
        <StatCard
          title="Total Outstanding"
          value={`$${totalOutstanding.toLocaleString()}`}
          icon={AlertCircle}
          trend={totalOutstanding > 0 ? 'down' : 'neutral'}
          trendValue={`$${totalOutstanding.toLocaleString()}`}
          description="pipeline receivables"
        />
        <StatCard
          title="Pending Tasks"
          value={pendingTasks}
          icon={CheckSquare}
          description={`${tasks.length} total tasks`}
        />
        <StatCard
          title="Overdue Tasks"
          value={overdueTasks}
          icon={Clock}
          trend={overdueTasks > 0 ? 'down' : 'neutral'}
          trendValue={overdueTasks > 0 ? `${overdueTasks} overdue` : 'On schedule'}
          description={overdueTasks > 0 ? 'Urgent action required' : 'All deadlines on track'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent Projects & Payments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Projects */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Active Projects Pipeline</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
                View All
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100">
                {projects.slice(0, 5).map(project => {
                  const client = clients.find(c => c.id === project.clientId);
                  return (
                    <div 
                      key={project.id} 
                      className="p-4 hover:bg-gray-50 flex items-center justify-between cursor-pointer"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <div>
                        <p className="font-semibold text-gray-900">{project.name}</p>
                        <p className="text-xs text-gray-500">{client?.name} ({client?.businessName})</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={
                          project.status === 'Completed' ? 'success' : 
                          project.status === 'In Progress' ? 'info' : 'default'
                        }>
                          {project.status}
                        </Badge>
                        <p className="text-xs text-gray-500">Total: ${project.totalAmount.toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })}
                {projects.length === 0 && (
                  <div className="p-6 text-center text-gray-500 text-sm">No projects found.</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Payments */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Recent Verified Payments</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/payments')}>
                View All
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100">
                {payments.slice(0, 5).map(payment => {
                  const client = clients.find(c => c.id === payment.clientId);
                  const project = projects.find(p => p.id === payment.projectId);
                  return (
                    <div key={payment.id} className="p-4 hover:bg-gray-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
                          <CreditCard className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">+${payment.amount.toLocaleString()}</p>
                          <p className="text-xs text-gray-500">{client?.name} • {project?.name || 'Project'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          {payment.paymentMethod}
                        </span>
                        <p className="text-xs text-gray-400 mt-1">{new Date(payment.paymentDate).toLocaleDateString()}</p>
                      </div>
                    </div>
                  );
                })}
                {payments.length === 0 && (
                  <div className="p-6 text-center text-gray-500 text-sm">No payments recorded yet.</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Follow-ups, Deadlines & Activity */}
        <div className="space-y-6">
          {/* Client Follow-ups & Reminders Widget */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                Pending Follow-ups ({pendingFollowUps.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100">
                {pendingFollowUps.slice(0, 4).map(fu => {
                  const client = clients.find(c => c.id === fu.clientId);
                  return (
                    <div 
                      key={fu.id} 
                      className="p-3.5 hover:bg-gray-50 cursor-pointer"
                      onClick={() => navigate(`/clients/${fu.clientId}`)}
                    >
                      <div className="flex justify-between items-start">
                        <p className="text-xs font-semibold text-blue-700">{fu.followUpType}</p>
                        <span className="text-xs text-gray-400">{new Date(fu.followUpDate).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm font-medium text-gray-900 mt-0.5">{client?.name || 'Client'}</p>
                      <p className="text-xs text-gray-600 line-clamp-1 mt-0.5">{fu.notes}</p>
                    </div>
                  );
                })}
                {pendingFollowUps.length === 0 && (
                  <div className="p-4 text-center text-gray-500 text-xs">No pending follow-ups.</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Task Deadlines */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" />
                Upcoming Deadlines
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100">
                {tasks.filter(t => t.status !== 'Completed').slice(0, 4).map(task => (
                  <div key={task.id} className="p-3.5 hover:bg-gray-50 flex items-start gap-3">
                    <Clock className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Due {new Date(task.dueDate).toLocaleDateString()}</p>
                    </div>
                    <Badge variant={task.priority === 'Urgent' || task.priority === 'High' ? 'danger' : 'default'}>
                      {task.priority}
                    </Badge>
                  </div>
                ))}
                {tasks.length === 0 && (
                  <div className="p-4 text-center text-gray-500 text-xs">No pending tasks.</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Activity Logs */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-600" />
                Audit Trail
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100 max-h-56 overflow-y-auto">
                {activityLogs.slice(0, 6).map(log => (
                  <div key={log.id} className="p-3 hover:bg-gray-50 flex items-start gap-2.5">
                    <div className="h-6 w-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0 mt-0.5">
                      <Activity className="h-3 w-3" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-800 leading-tight">{log.details}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
