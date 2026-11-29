import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, LockKeyhole, Plus, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import { useProfile } from '../context/AppContext';
import { Card, Chip, PageHeader } from '../components/ui';
import { defaultProfile } from '../../shared/planning';
import type { FamilyMember, FamilyProfile } from '../../shared/types';
import {
  ACTIVITY_TIME_OPTIONS,
  BUDGET_OPTIONS,
  COMMUTE_OPTIONS,
  OUTDOOR_PREFERENCE_OPTIONS,
  OUTDOOR_TIME_OPTIONS,
  readOption,
} from '../lib/profileOptions';

export function Profile() {
  const { profile, updateProfile, resetProfile } = useProfile();
  const [newName, setNewName] = useState('');
  const [savedTick, setSavedTick] = useState(0);

  useEffect(() => {
    if (savedTick === 0) return;
    const timer = window.setTimeout(() => setSavedTick(0), 1600);
    return () => window.clearTimeout(timer);
  }, [savedTick]);

  const commit = (next: FamilyProfile) => {
    updateProfile(next);
    setSavedTick((tick) => tick + 1);
  };

  const addMember = () => {
    const label = newName.trim();
    if (!label || label.length > 60 || profile.members.length >= 12) return;
    const member: FamilyMember = {
      id: `member-${Date.now()}`,
      label: label.slice(0, 60),
      outdoorPreference: 'medium',
    };
    commit({ ...profile, members: [...profile.members, member] });
    setNewName('');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Family profile"
        title="Make recommendations feel like yours"
        description="Add only the household context you are comfortable sharing. No health conditions, diagnoses or precise locations are requested."
        action={
          <button type="button" className="btn-secondary" onClick={() => { resetProfile(); setSavedTick((tick) => tick + 1); }}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
          </button>
        }
      />

      {savedTick > 0 ? <p role="status" className="mb-4 rounded-xl border border-brand-300 bg-brand-50 px-4 py-3 text-sm text-brand-900 dark:bg-brand-500/10 dark:text-brand-100">Preferences saved in this browser.</p> : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-base font-bold"><HeartHandshake className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Household</h2>
            <div className="mt-4">
              <label htmlFor="household-name" className="label">Household name</label>
              <input
                id="household-name"
                className="input mt-1.5"
                value={profile.householdName}
                maxLength={80}
                onChange={(event) => commit({ ...profile, householdName: event.target.value.slice(0, 80) })}
                placeholder="e.g. Our family"
              />
              <p className="mt-1 text-xs text-muted">Used only to personalise the assistant&apos;s language.</p>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-base font-bold"><UserPlus className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Household members</h2>
            <p className="mt-1 text-xs text-muted">General labels only — for example “Parent”, “Teen”, “Child”. No medical information.</p>
            <ul className="mt-4 space-y-3">
              {profile.members.map((member, index) => (
                <li key={member.id} className="rounded-xl border border-line p-3">
                  <div className="flex gap-2">
                    <label htmlFor={`member-${member.id}`} className="sr-only">Member {index + 1} label</label>
                    <input
                      id={`member-${member.id}`}
                      className="input"
                      value={member.label}
                      maxLength={60}
                      onChange={(event) =>
                        commit({
                          ...profile,
                          members: profile.members.map((item) =>
                            item.id === member.id ? { ...item, label: event.target.value.slice(0, 60) } : item,
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      className="btn-secondary px-3"
                      aria-label={`Remove ${member.label}`}
                      disabled={profile.members.length <= 1}
                      onClick={() => commit({ ...profile, members: profile.members.filter((item) => item.id !== member.id) })}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label htmlFor={`preference-${member.id}`} className="text-xs text-muted">Outdoor time preference</label>
                    <select
                      id={`preference-${member.id}`}
                      className="input max-w-[180px] py-1.5 text-xs"
                      value={member.outdoorPreference}
                      onChange={(event) => {
                        const preference = readOption(event.target.value, OUTDOOR_PREFERENCE_OPTIONS);
                        if (!preference) return;
                        commit({
                          ...profile,
                          members: profile.members.map((item) =>
                            item.id === member.id ? { ...item, outdoorPreference: preference } : item,
                          ),
                        });
                      }}
                    >
                      {OUTDOOR_PREFERENCE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <label htmlFor="new-member" className="sr-only">New member label</label>
              <input
                id="new-member"
                className="input"
                value={newName}
                maxLength={60}
                onChange={(event) => setNewName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addMember();
                  }
                }}
                placeholder="Add a household member"
                disabled={profile.members.length >= 12}
              />
              <button type="button" className="btn-primary px-3" onClick={addMember} disabled={!newName.trim() || profile.members.length >= 12} aria-label="Add household member">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {profile.members.length >= 12 ? <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Maximum of 12 members reached.</p> : null}
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-base font-bold">Routine preferences</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="profile-commute" className="label">Preferred commute</label>
                <select id="profile-commute" className="input mt-1.5" value={profile.preferredCommute} onChange={(event) => {
                  const value = readOption(event.target.value, COMMUTE_OPTIONS);
                  if (value) commit({ ...profile, preferredCommute: value });
                }}>
                  {COMMUTE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="profile-outdoor" className="label">Typical outdoor time</label>
                <select id="profile-outdoor" className="input mt-1.5" value={profile.outdoorTime} onChange={(event) => {
                  const value = readOption(event.target.value, OUTDOOR_TIME_OPTIONS);
                  if (value) commit({ ...profile, outdoorTime: value });
                }}>
                  {OUTDOOR_TIME_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="profile-activity" className="label">Preferred activity time</label>
                <select id="profile-activity" className="input mt-1.5" value={profile.activityTime} onChange={(event) => {
                  const value = readOption(event.target.value, ACTIVITY_TIME_OPTIONS);
                  if (value) commit({ ...profile, activityTime: value });
                }}>
                  {ACTIVITY_TIME_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="profile-budget" className="label">Indoor improvement budget</label>
                <select id="profile-budget" className="input mt-1.5" value={profile.budget} onChange={(event) => {
                  const value = readOption(event.target.value, BUDGET_OPTIONS);
                  if (value) commit({ ...profile, budget: value });
                }}>
                  {BUDGET_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold">Alerts and privacy</h2>
            <p className="mt-2 text-sm text-muted">Alert switches are managed in the alert centre. The profile never stores health data or exact addresses.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Chip className="bg-elevated text-muted"><LockKeyhole className="h-3 w-3" aria-hidden="true" /> Stored locally</Chip>
              <Chip className="bg-elevated text-muted">{profile.members.length} members</Chip>
              <Chip className="bg-elevated text-muted">{defaultProfile().preferredCommute === profile.preferredCommute ? 'Default commute' : 'Custom commute'}</Chip>
            </div>
            <Link to="/alerts" className="btn-secondary mt-4">Manage alert preferences</Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
