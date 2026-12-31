import React, { useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Download, TrendingUp, DollarSign, PieChart as PieChartIcon, CheckCircle2, Clock } from 'lucide-react';
import { useAppContext } from '@/store/AppContext';
import { calculateAgencyFinancialMetrics } from '@/lib/financials';

export function Reports() {
  const { clients, projects, payments, services } = useAppContext();

  const metrics = useMemo(() => {
    return calculateAgencyFinancialMetrics(projects, payments);
  }, [projects, payments]);

  // Monthly Revenue Breakdown (grouped by YYYY-MM)
  const monthlyRevenue = useMemo(() => {
    const months: Record<string, number> = {};
    payments.forEach(p => {
      const month = p.paymentDate.substring(0, 7); // YYYY-MM
      months[month] = (months[month] || 0) + p.amount;
    });

    const sortedMonths = Object.keys(months).sort();
    return sortedMonths.map(m => ({
      month: m,
      amount: months[m],
    }));
  }, [payments]);

  // Payment Method Breakdown
  const methodBreakdown = useMemo(() => {
    const methods: Record<string, number> = {};
    payments.forEach(p => {
      methods[p.paymentMethod] = (methods[p.paymentMethod] || 0) + p.amount;
    });

    return Object.entries(methods).map(([method, amount]) => ({
      method,
      amount,
      percentage: metrics.totalReceived > 0 ? Math.round((amount / metrics.totalReceived) * 100) : 0,
    }));
  }, [payments, metrics.totalReceived]);

  // Project Status Breakdown
  const projectStatusBreakdown = useMemo(() => {
    const statuses: Record<string, number> = {};
    projects.forEach(p => {
      statuses[p.status] = (statuses[p.status] || 0) + 1;
    });
    return Object.entries(statuses).map(([status, count]) => ({
      status,
      count,
      percentage: projects.length > 0 ? Math.round((count / projects.length) * 100) : 0,
    }));
  }, [projects]);

  // Outstanding Balances by Client
  const clientBalances = useMemo(() => {
    return clients.map(client => {
      const clientProjs = projects.filter(p => p.clientId === client.id);
      const totalContract = clientProjs.reduce((s, p) => s + p.totalAmount, 0);
      const clientPays = payments.filter(p => p.clientId === client.id);
      const totalPaid = clientPays.reduce((s, p) => s + p.amount, 0);
      const outstanding = Math.max(0, totalContract - totalPaid);
      return {
        id: client.id,
        name: client.name,
        businessName: client.businessName,
        totalContract,
        totalPaid,
        outstanding,
      };
    }).sort((a, b) => b.outstanding - a.outstanding);
  }, [clients, projects, payments]);

  const exportReportData = () => {
    const reportPayload = {
      generatedAt: new Date().toISOString(),
      summary: metrics,
      monthlyRevenue,
      methodBreakdown,
      projectStatusBreakdown,
      clientBalances,
    };

    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agency_report_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxMonthAmount = Math.max(...monthlyRevenue.map(m => m.amount), 1);

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Reports & Analytics" 
        description="Comprehensive financial reporting, performance indicators, and client distributions."
        action={
          <Button variant="outline" onClick={exportReportData}>
            <Download className="h-4 w-4 mr-2" />
            Export Report (JSON)
          </Button>
        }
      />

      {/* KPI Top Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-blue-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">${metrics.totalReceived.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-amber-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Outstanding</p>
              <p className="text-2xl font-bold text-amber-700">${metrics.totalOutstanding.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-emerald-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Collection Rate</p>
              <p className="text-2xl font-bold text-emerald-700">{metrics.collectionRate}%</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-purple-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Total Pipeline</p>
              <p className="text-2xl font-bold text-purple-700">${metrics.totalProjectValue.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Monthly Revenue Bar Visualization */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {monthlyRevenue.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No payments recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {monthlyRevenue.map(m => {
                  const pct = Math.round((m.amount / maxMonthAmount) * 100);
                  return (
                    <div key={m.month} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-gray-700">{m.month}</span>
                        <span className="text-emerald-600 font-bold">${m.amount.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3">
                        <div 
                          className="bg-blue-600 h-3 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Methods Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Method Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {methodBreakdown.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No payment methods recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {methodBreakdown.map(item => (
                  <div key={item.method} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-gray-700">{item.method} ({item.percentage}%)</span>
                      <span className="text-gray-900 font-bold">${item.amount.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-3">
                      <div 
                        className="bg-emerald-500 h-3 rounded-full transition-all"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Project Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Project Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {projectStatusBreakdown.map(st => (
                <div key={st.status} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-xs text-gray-500 font-medium">{st.status}</p>
                  <p className="text-xl font-bold text-gray-900">{st.count} projects</p>
                  <p className="text-xs text-blue-600 font-medium mt-1">{st.percentage}% of total</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Outstanding Balances */}
        <Card>
          <CardHeader>
            <CardTitle>Outstanding Receivables by Client</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {clientBalances.filter(c => c.outstanding > 0).length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-6">All clients are fully paid up!</p>
              ) : (
                clientBalances.filter(c => c.outstanding > 0).map(c => (
                  <div key={c.id} className="p-2.5 rounded-lg border border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">{c.businessName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-amber-700">${c.outstanding.toLocaleString()}</p>
                      <p className="text-xs text-gray-400">Total: ${c.totalContract.toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
