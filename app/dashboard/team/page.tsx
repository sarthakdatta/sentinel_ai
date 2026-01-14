'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

// Icons
const UsersIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
  </svg>
);

const PlusIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const TrashIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const MailIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
  </svg>
);

const GlobeIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

interface Team {
  id: string;
  name: string;
  owner_id: string;
  member_count: number;
  website_count: number;
  user_role: string;
}

interface Member {
  id: string;
  user_id: string;
  email: string;
  user_name: string;
  role: string;
  joined_at: string;
}

interface Invite {
  id: string;
  email: string;
  role: string;
  expires_at: string;
}

interface Website {
  id: string;
  url: string;
  name: string;
  scan_count: number;
  latest_risk_score: number;
}

export default function TeamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const userData = await api.getCurrentUser();
      setUser(userData);

      // Get user's teams
      const teamsRes = await api.request('/api/teams');
      const teams = teamsRes.teams || [];
      
      if (teams.length > 0) {
        const teamData = teams[0];
        setTeam(teamData);
        
        // Load team details
        const detailsRes = await api.request(`/api/teams/${teamData.id}`);
        setMembers(detailsRes.members || []);
        setInvites(detailsRes.invites || []);
        setWebsites(detailsRes.websites || []);
      }
    } catch (error: any) {
      if (error.message?.includes('403')) {
        // Not authorized / no team
        setTeam(null);
      } else {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail || !team) return;
    
    setInviting(true);
    setError(null);

    try {
      await api.request(`/api/teams/${team.id}/invites`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      
      setShowInviteModal(false);
      setInviteEmail('');
      setInviteRole('member');
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to send invite');
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!team || !confirm('Are you sure you want to remove this member?')) return;

    try {
      await api.request(`/api/teams/${team.id}/members/${userId}`, {
        method: 'DELETE',
      });
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to remove member');
    }
  };

  const handleCancelInvite = async (inviteId: string) => {
    if (!team) return;

    try {
      await api.request(`/api/teams/${team.id}/invites/${inviteId}`, {
        method: 'DELETE',
      });
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to cancel invite');
    }
  };

  const handleCreateTeam = async () => {
    const name = prompt('Enter team name:');
    if (!name) return;

    try {
      await api.request('/api/teams', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create team');
    }
  };

  const canManage = team && ['owner', 'admin'].includes(team.user_role);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // No team - show upgrade prompt
  if (!team) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
        <div className="max-w-2xl mx-auto text-center py-20">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-sage-500/20 flex items-center justify-center text-sage-500">
            <UsersIcon />
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-900 dark:text-white mb-4">
            Team Management
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-8">
            Team management is available on the Agency plan. Collaborate with your team members and manage multiple client websites from a single dashboard.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="/dashboard/plans"
              className="px-6 py-3 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors"
            >
              Upgrade to Agency
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-slate-900 dark:text-white">
              {team.name}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Manage your team members and client websites
            </p>
          </div>
          {canManage && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors"
            >
              <PlusIcon />
              Invite Member
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-sage-500/20 flex items-center justify-center text-sage-500">
                <UsersIcon />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{members.length}</div>
                <div className="text-sm text-slate-500">Team Members</div>
              </div>
            </div>
          </div>
          <div className="p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-500">
                <MailIcon />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{invites.length}</div>
                <div className="text-sm text-slate-500">Pending Invites</div>
              </div>
            </div>
          </div>
          <div className="p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-500">
                <GlobeIcon />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{websites.length}</div>
                <div className="text-sm text-slate-500">Websites</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Members */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Team Members</h2>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-700">
              {members.map((member) => (
                <div key={member.id} className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 font-medium">
                      {(member.user_name || member.email).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">
                        {member.user_name || member.email}
                      </div>
                      <div className="text-sm text-slate-500">{member.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      member.role === 'owner' 
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                        : member.role === 'admin'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}>
                      {member.role}
                    </span>
                    {canManage && member.role !== 'owner' && (
                      <button
                        onClick={() => handleRemoveMember(member.user_id)}
                        className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Invites */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Pending Invites</h2>
            </div>
            {invites.length === 0 ? (
              <div className="px-6 py-8 text-center text-slate-500">
                No pending invites
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {invites.map((invite) => (
                  <div key={invite.id} className="px-6 py-4 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{invite.email}</div>
                      <div className="text-sm text-slate-500">
                        Expires {new Date(invite.expires_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        {invite.role}
                      </span>
                      {canManage && (
                        <button
                          onClick={() => handleCancelInvite(invite.id)}
                          className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <TrashIcon />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Websites */}
        <div className="mt-8 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Team Websites</h2>
            <Link
              href="/dashboard/websites"
              className="text-sm text-sage-500 hover:text-sage-400"
            >
              Manage Websites →
            </Link>
          </div>
          {websites.length === 0 ? (
            <div className="px-6 py-8 text-center text-slate-500">
              No websites added yet
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-700">
              {websites.map((website) => (
                <div key={website.id} className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                      <GlobeIcon />
                    </div>
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{website.name || website.url}</div>
                      <div className="text-sm text-slate-500">{website.scan_count} scans</div>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    website.latest_risk_score > 50
                      ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                      : website.latest_risk_score > 25
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                      : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                  }`}>
                    Risk: {website.latest_risk_score || 0}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
              Invite Team Member
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-sage-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-sage-500 focus:border-transparent"
                >
                  <option value="member">Member (view only)</option>
                  <option value="admin">Admin (can manage)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowInviteModal(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleInvite}
                disabled={inviting || !inviteEmail}
                className="px-4 py-2 bg-sage-500 text-white rounded-xl font-medium hover:bg-sage-400 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {inviting ? <LoadingSpinner /> : null}
                Send Invite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}





