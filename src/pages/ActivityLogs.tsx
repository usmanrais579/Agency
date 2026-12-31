import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useAppContext } from '@/store/AppContext';
import { Activity, Search, Filter, ShieldCheck, DollarSign, FolderKanban, Users, CheckSquare } from 'lucide-react';

export function ActivityLogs() {
  const { activityLogs, users } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [entityFilter, setEntityFilter] = useState('All');

  const filteredLogs = useMemo(() => {
    return activityLogs.filter(log => {
      const user = users.find(u => u.id === log.userId);
      const matchesSearch = 
        log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user && user.name.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesEntity = entityFilter === 'All' || log.entityType === entityFilter;
      return matchesSearch && matchesEntity;
    });
  }, [activityLogs, users, searchTerm, entityFilter]);

  const getEntityIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'client':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'project':
        return <FolderKanban className="h-4 w-4 text-purple-500" />;
      case 'payment':
        return <DollarSign className="h-4 w-4 text-emerald-500" />;
      case 'invoice':
        return <DollarSign className="h-4 w-4 text-amber-500" />;
      case 'task':
        return <CheckSquare className="h-4 w-4 text-indigo-500" />;
      default:
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Activity Logs" 
        description="Live system-wide audit trail and security log of all agency actions."
      />

      <Card>
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input 
              placeholder="Search audit trail by action, user, details..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={entityFilter} onChange={e => setEntityFilter(e.target.value)}>
              <option value="All">All Categories</option>
              <option value="Client">Clients</option>
              <option value="Project">Projects</option>
              <option value="Payment">Payments</option>
              <option value="Invoice">Invoices</option>
              <option value="Task">Tasks</option>
              <option value="System">System</option>
            </Select>
          </div>
          {(searchTerm || entityFilter !== 'All') && (
            <Button variant="ghost" onClick={() => { setSearchTerm(''); setEntityFilter('All'); }}>
              Clear
            </Button>
          )}
        </div>

        <div className="divide-y divide-gray-100">
          {filteredLogs.map((log) => {
            const user = users.find(u => u.id === log.userId);
            return (
              <div key={log.id} className="p-4 hover:bg-gray-50/70 transition-colors flex items-start gap-4">
                <div className="h-9 w-9 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0">
                  {getEntityIcon(log.entityType)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-sm text-gray-900 font-medium">
                      <span>{user?.name || 'System'}</span>
                      <span className="text-gray-500 font-normal"> · {log.details}</span>
                    </p>
                    <span className="text-[11px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                      {log.entityType}
                    </span>
                    <span className="text-xs text-gray-400">Action: {log.action}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredLogs.length === 0 && (
            <div className="p-8 text-center text-gray-500 text-sm">
              No activity logs match your criteria.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
