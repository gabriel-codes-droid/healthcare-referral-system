import { useEffect, useState } from 'react';
import { canManageOrg } from '../firebase/auth';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../Types';

const LABELS = { pending: 'Pending', approved: 'Approved', rejected: 'No access' };
const ORDER = { pending: 0, approved: 1, rejected: 2 };

export default function Accounts() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<User[] | null>(null);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAccounts()
      .then(setAccounts)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load accounts'));
  }, []);

  const setStatus = async (account: User, status: User['status']) => {
    if (status === 'rejected' && !window.confirm(`Remove access for ${account.name} (${account.email})?`)) return;
    setSaving(account.id);
    setError('');
    try {
      await api.setAccountStatus(account.id, status);
      setAccounts((list) => list && list.map((item) => (item.id === account.id ? { ...item, status } : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update the account');
    } finally {
      setSaving('');
    }
  };

  const setManager = async (account: User, orgAdmin: boolean) => {
    const question = orgAdmin
      ? `Let ${account.name} (${account.email}) approve and suspend everyone who signs up as ${account.organization}?`
      : `Stop ${account.name} from managing accounts for ${account.organization}? They keep their own access.`;
    if (!window.confirm(question)) return;
    setSaving(account.id);
    setError('');
    try {
      await api.setAccountManager(account.id, orgAdmin);
      setAccounts(
        (list) =>
          list &&
          list.map((item) =>
            item.id === account.id ? { ...item, orgAdmin, status: orgAdmin ? 'approved' : item.status } : item
          )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update the account');
    } finally {
      setSaving('');
    }
  };

  const isAdmin = user?.role === 'admin';
  const sorted = [...(accounts ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Accounts</h1>
          <p>
            {isAdmin
              ? 'Make one person you trust the manager of each organization. They approve everyone else who works there.'
              : `Approve only people you know work at ${user?.organization}. Approved accounts can open its patient records.`}
          </p>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Organization</th>
                <th>Status</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    {accounts || error ? 'No accounts to show' : 'Loading accounts...'}
                  </td>
                </tr>
              ) : (
                sorted.map((account) => (
                  <tr key={account.id}>
                    <td>{account.name}</td>
                    <td>{account.email}</td>
                    <td className="capitalize">{account.role}</td>
                    <td>
                      {account.organization}
                      {account.orgAdmin && <span className="manager-tag">Manager</span>}
                    </td>
                    <td>
                      <span className={`status ${account.status === 'approved' ? 'accepted' : account.status}`}>
                        {LABELS[account.status]}
                      </span>
                    </td>
                    <td>
                      {account.id === user?.id ? (
                        'You'
                      ) : !isAdmin && account.orgAdmin ? (
                        'Managed by an administrator'
                      ) : (
                        <div className="account-actions">
                          {account.status !== 'approved' && (
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={saving === account.id}
                              onClick={() => setStatus(account, 'approved')}
                            >
                              Approve
                            </button>
                          )}
                          {isAdmin && canManageOrg(account) && (
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={saving === account.id}
                              onClick={() => setManager(account, !account.orgAdmin)}
                            >
                              {account.orgAdmin ? 'Remove as manager' : 'Make manager'}
                            </button>
                          )}
                          {account.status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={saving === account.id}
                              onClick={() => setStatus(account, 'rejected')}
                            >
                              {account.status === 'pending' ? 'Decline' : 'Suspend'}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
