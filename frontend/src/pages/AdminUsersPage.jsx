import { useState } from 'react';
import { RefreshCw, Shield, UserPlus } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import PageHeader from '../components/common/PageHeader';
import ChartCard from '../components/common/ChartCard';
import DataTable from '../components/ui/DataTable';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { pushToast } = useToast();
  const [roleFilter, setRoleFilter] = useState('all');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('viewer');
  const [newOrg, setNewOrg] = useState('');
  const [creating, setCreating] = useState(false);

  const { data, loading, error, refetch } = useAsyncData(
    () => authService.listUsers({ role: roleFilter }),
    [roleFilter]
  );

  const handleRoleChange = async (targetUser, nextRole) => {
    try {
      await authService.updateUser(targetUser.id, { role: nextRole });
      pushToast({
        title: 'Role updated',
        description: `${targetUser.username} is now ${nextRole}.`,
        tone: 'success',
      });
      refetch();
    } catch (err) {
      pushToast({
        title: 'Role update blocked',
        description: err?.message || 'Unable to change user role.',
        tone: 'error',
      });
    }
  };

  const handleToggleActive = async (targetUser) => {
    try {
      await authService.updateUser(targetUser.id, { is_active: !targetUser.is_active });
      pushToast({
        title: targetUser.is_active ? 'Account deactivated' : 'Account activated',
        description: targetUser.username,
        tone: 'info',
      });
      refetch();
    } catch (err) {
      pushToast({
        title: 'Action blocked',
        description: err?.message || 'Unable to update user status.',
        tone: 'error',
      });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await authService.createUser({
        username: newUsername,
        email: newEmail,
        password: newPassword,
        role: newRole,
        organization: newOrg,
      });
      pushToast({
        title: 'User provisioned',
        description: `${newUsername} (${newRole}) created cleanly.`,
        tone: 'success',
      });
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewOrg('');
      refetch();
    } catch (err) {
      pushToast({
        title: 'User creation failed',
        description: err?.message || 'Check password strength and unique username/email.',
        tone: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const users = data?.results || [];

  const columns = [
    { key: 'username', label: 'Username', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'organization', label: 'Organization', render: (u) => u.organization || '—' },
    {
      key: 'role',
      label: 'RBAC Role',
      render: (u) => {
        const isSelf = u.id === currentUser?.id;
        return (
          <select
            aria-label={`Role for ${u.username}`}
            value={u.role}
            disabled={isSelf}
            onChange={(e) => handleRoleChange(u, e.target.value)}
            className="rounded border border-white/15 bg-[#050C1A] px-2 py-1 text-xs text-[#28D7FF] disabled:opacity-60"
          >
            <option value="viewer">viewer</option>
            <option value="analyst">analyst</option>
            <option value="admin">admin</option>
          </select>
        );
      },
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (u) => (
        <Button
          variant="ghost"
          size="sm"
          disabled={u.id === currentUser?.id}
          onClick={() => handleToggleActive(u)}
        >
          <span className={u.is_active ? 'text-emerald-300' : 'text-rose-300'}>
            {u.is_active ? 'Active' : 'Disabled'}
          </span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User & Role Administration"
        subtitle="Manage viewer, analyst, and administrator accounts cleanly (Admin RBAC required)."
        badge="RBAC · Admin Only"
        breadcrumbs={[
          { label: 'JALNETRA', to: '/' },
          { label: 'System' },
          { label: 'User Administration' },
        ]}
        actions={
          <Button variant="secondary" size="sm" onClick={refetch}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form onSubmit={handleCreateUser} className="ocean-panel space-y-3 rounded p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2">
            <UserPlus className="h-4 w-4 text-[#28D7FF]" />
            <h2 className="text-sm font-medium text-[#F4F8FF]">Provision Account</h2>
          </div>
          <Input label="Username" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} required />
          <Input label="Email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
          <Input label="Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          <Input label="Organization" value={newOrg} onChange={(e) => setNewOrg(e.target.value)} />
          <Select
            label="Role"
            value={newRole}
            onChange={setNewRole}
            options={[
              { value: 'viewer', label: 'Viewer (Read-Only)' },
              { value: 'analyst', label: 'Analyst (Acknowledge/Predict)' },
              { value: 'admin', label: 'Administrator' },
            ]}
          />
          <Button type="submit" variant="primary" disabled={creating} className="w-full">
            {creating ? 'Creating...' : 'Create Account'}
          </Button>
        </form>

        <div className="lg:col-span-2">
          <ChartCard
            title="Registered Platform Accounts"
            subtitle="Self-demotion is blocked by backend RBAC policy"
            badge={`${users.length} users`}
            actions={
              <Select
                ariaLabel="Filter users by role"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: 'all', label: 'All Roles' },
                  { value: 'admin', label: 'Admins' },
                  { value: 'analyst', label: 'Analysts' },
                  { value: 'viewer', label: 'Viewers' },
                ]}
              />
            }
          >
            <DataTable columns={columns} rows={users} rowKey="id" pageSize={10} />
          </ChartCard>
        </div>
      </section>
    </div>
  );
}
