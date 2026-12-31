import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Plus, Shield, Check, X, UserCheck, UserX } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAppContext } from '@/store/AppContext';
import { useAuth } from '@/store/AuthContext';
import { Role, User } from '@/types';

export function Team() {
  const { users, addUser, updateUser } = useAppContext();
  const { role: currentUserRole } = useAuth();

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    role: Role;
  }>({
    name: '',
    email: '',
    role: 'Team Member',
  });

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    await addUser({
      name: formData.name,
      email: formData.email,
      role: formData.role,
      isActive: true,
    });

    setIsInviteModalOpen(false);
    setFormData({ name: '', email: '', role: 'Team Member' });
  };

  const handleToggleStatus = async (user: User) => {
    await updateUser(user.id, { isActive: !user.isActive });
  };

  const handleRoleChange = async (user: User, newRole: Role) => {
    await updateUser(user.id, { role: newRole });
  };

  const getRoleBadgeVariant = (role: Role) => {
    switch (role) {
      case 'Admin': return 'danger';
      case 'Project Manager': return 'info';
      case 'Accountant': return 'success';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Team & Role Management" 
        description="Invite agency staff, assign roles, and configure role-based access permissions."
        action={
          currentUserRole === 'Admin' ? (
            <Button onClick={() => setIsInviteModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Invite Team Member
            </Button>
          ) : undefined
        }
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff Member</TableHead>
              <TableHead>Assigned Role</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Account Status</TableHead>
              {currentUserRole === 'Admin' && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {currentUserRole === 'Admin' ? (
                    <Select 
                      value={user.role} 
                      onChange={(e) => handleRoleChange(user, e.target.value as Role)}
                      className="w-44 text-xs"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Project Manager">Project Manager</option>
                      <option value="Accountant">Accountant</option>
                      <option value="Team Member">Team Member</option>
                    </Select>
                  ) : (
                    <Badge variant={getRoleBadgeVariant(user.role)}>{user.role}</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-xs text-gray-600">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={user.isActive ? 'success' : 'default'}>
                    {user.isActive ? 'Active' : 'Disabled'}
                  </Badge>
                </TableCell>
                {currentUserRole === 'Admin' && (
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleToggleStatus(user)}
                      className={user.isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}
                    >
                      {user.isActive ? (
                        <>
                          <UserX className="h-3.5 w-3.5 mr-1" /> Deactivate
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5 mr-1" /> Activate
                        </>
                      )}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Role-Based Access Control Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Role-Based Access Control (RBAC) Matrix
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/50">
                  <th className="py-2.5 px-3 font-semibold text-gray-700">Module / Capability</th>
                  <th className="py-2.5 px-3 font-semibold text-blue-800 text-center">Admin</th>
                  <th className="py-2.5 px-3 font-semibold text-gray-700 text-center">Project Manager</th>
                  <th className="py-2.5 px-3 font-semibold text-emerald-800 text-center">Accountant</th>
                  <th className="py-2.5 px-3 font-semibold text-gray-700 text-center">Team Member</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="py-2 px-3 font-medium text-gray-800">Clients (Create, Edit, Archive)</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center text-gray-400">View Only</td>
                  <td className="py-2 px-3 text-center text-gray-400">View Only</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-gray-800">Projects & Tasks Management</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center text-gray-400">View Only</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-gray-800">Financials, Payments & Invoices</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center text-gray-400">View Only</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center"><X className="h-4 w-4 text-red-400 inline" /></td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-gray-800">Financial Reports & Exports</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center text-gray-400">View Only</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center"><X className="h-4 w-4 text-red-400 inline" /></td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-gray-800">Agency Settings & Team Roles</td>
                  <td className="py-2 px-3 text-center"><Check className="h-4 w-4 text-emerald-600 inline" /></td>
                  <td className="py-2 px-3 text-center"><X className="h-4 w-4 text-red-400 inline" /></td>
                  <td className="py-2 px-3 text-center"><X className="h-4 w-4 text-red-400 inline" /></td>
                  <td className="py-2 px-3 text-center"><X className="h-4 w-4 text-red-400 inline" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Invite Member Modal */}
      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Invite Agency Team Member">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <Input 
              required
              placeholder="e.g. Sara Malik"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Work Email *</label>
            <Input 
              type="email"
              required
              placeholder="sara@agency.com"
              value={formData.email}
              onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Initial Role *</label>
            <Select 
              value={formData.role}
              onChange={e => setFormData(prev => ({ ...prev, role: e.target.value as Role }))}
            >
              <option value="Admin">Admin</option>
              <option value="Project Manager">Project Manager</option>
              <option value="Accountant">Accountant</option>
              <option value="Team Member">Team Member</option>
            </Select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={() => setIsInviteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
