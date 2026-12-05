import { useEffect, useState } from 'react';
import { AlertCircle, Check, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { updateUserProfile } from '../services/firestoreService';

export function ProfileView() {
  const { user, profile, setProfile } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [education, setEducation] = useState(profile?.education || '');
  const [experience, setExperience] = useState(profile?.experience || '');
  const [locationPreference, setLocationPreference] = useState(
    profile?.locationPreference || '',
  );
  const [workModePreference, setWorkModePreference] = useState<
    'remote' | 'onsite' | 'hybrid' | 'any'
  >(profile?.workModePreference || 'any');
  const [opportunityTypePreference, setOpportunityTypePreference] = useState<
    'internship' | 'full_time' | 'both'
  >(profile?.opportunityTypePreference || 'both');

  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [preferredRoles, setPreferredRoles] = useState<string[]>(
    profile?.preferredRoles || [],
  );
  const [roleInput, setRoleInput] = useState('');
  const [preferredIndustries, setPreferredIndustries] = useState<string[]>(
    profile?.preferredIndustries || [],
  );
  const [industryInput, setIndustryInput] = useState('');

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setEducation(profile.education);
    setExperience(profile.experience);
    setLocationPreference(profile.locationPreference);
    setWorkModePreference(profile.workModePreference);
    setOpportunityTypePreference(profile.opportunityTypePreference);
    setSkills(profile.skills);
    setPreferredRoles(profile.preferredRoles);
    setPreferredIndustries(profile.preferredIndustries);
  }, [profile]);

  const addTag = (
    value: string,
    list: string[],
    setter: (next: string[]) => void,
    clearInput: () => void,
    max: number,
  ) => {
    const clean = value.trim();
    if (!clean || list.length >= max) return;
    if (!list.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setter([...list, clean]);
    }
    clearInput();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setSaveError(null);
    setSavedBanner(false);
    setSaving(true);
    try {
      const updates = {
        displayName: displayName.trim() || profile.displayName,
        education: education.trim(),
        experience: experience.trim(),
        locationPreference: locationPreference.trim(),
        workModePreference,
        opportunityTypePreference,
        skills,
        preferredRoles,
        preferredIndustries,
      };
      await updateUserProfile(user.uid, updates);
      setProfile({ ...profile, ...updates, updatedAt: new Date() });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save profile preferences.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-[#111111]">Profile</h1>
        <p className="text-sm text-neutral-600 mt-1">
          Manage your education, skills, and preferences used for opportunity relevance matching.
        </p>
      </div>

      {saveError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{saveError}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-neutral-200">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Verified Account Email
            </label>
            <input
              type="email"
              disabled
              value={profile?.email || user?.email || ''}
              className="w-full px-3.5 py-2 text-sm bg-neutral-100 border border-neutral-200 rounded-lg text-neutral-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Education
            </label>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="e.g., B.Tech Computer Science, 2027"
              className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Preferred Location
            </label>
            <input
              type="text"
              value={locationPreference}
              onChange={(e) => setLocationPreference(e.target.value)}
              placeholder="e.g., Bengaluru, Hyderabad, Remote"
              className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Work Mode Preference
            </label>
            <select
              value={workModePreference}
              onChange={(e) =>
                setWorkModePreference(e.target.value as typeof workModePreference)
              }
              className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
            >
              <option value="any">Any</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Opportunity Type
            </label>
            <select
              value={opportunityTypePreference}
              onChange={(e) =>
                setOpportunityTypePreference(
                  e.target.value as typeof opportunityTypePreference,
                )
              }
              className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
            >
              <option value="both">Internships & Full-Time</option>
              <option value="internship">Internships Only</option>
              <option value="full_time">Full-Time Only</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Experience Summary
          </label>
          <textarea
            rows={3}
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            placeholder="Briefly summarise projects, previous internships, or coursework..."
            className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
          />
        </div>

        {/* Skills */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-neutral-700">
            Skills ({skills.length}/25)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTag(skillInput, skills, setSkills, () => setSkillInput(''), 25);
                }
              }}
              placeholder="Add a skill (e.g., React, Python, Cybersecurity)"
              className="flex-1 px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
            />
            <button
              type="button"
              onClick={() =>
                addTag(skillInput, skills, setSkills, () => setSkillInput(''), 25)
              }
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-neutral-100 border border-neutral-200 rounded-md text-[#111111]"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => setSkills(skills.filter((s) => s !== skill))}
                    className="text-neutral-500 hover:text-red-700"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Preferred Roles & Industries */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-neutral-700">
              Preferred Roles ({preferredRoles.length}/15)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag(
                      roleInput,
                      preferredRoles,
                      setPreferredRoles,
                      () => setRoleInput(''),
                      15,
                    );
                  }
                }}
                placeholder="e.g., Frontend, Security"
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() =>
                  addTag(
                    roleInput,
                    preferredRoles,
                    setPreferredRoles,
                    () => setRoleInput(''),
                    15,
                  )
                }
                className="px-3 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-50"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {preferredRoles.map((r) => (
                <span
                  key={r}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-neutral-100 border border-neutral-200 rounded-md"
                >
                  {r}
                  <button
                    type="button"
                    onClick={() =>
                      setPreferredRoles(preferredRoles.filter((item) => item !== r))
                    }
                  >
                    <X className="w-3 h-3 text-neutral-500" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-neutral-700">
              Preferred Industries ({preferredIndustries.length}/15)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={industryInput}
                onChange={(e) => setIndustryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag(
                      industryInput,
                      preferredIndustries,
                      setPreferredIndustries,
                      () => setIndustryInput(''),
                      15,
                    );
                  }
                }}
                placeholder="e.g., Fintech, Cloud"
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() =>
                  addTag(
                    industryInput,
                    preferredIndustries,
                    setPreferredIndustries,
                    () => setIndustryInput(''),
                    15,
                  )
                }
                className="px-3 py-2 text-xs font-medium border border-neutral-300 rounded-lg hover:bg-neutral-50"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {preferredIndustries.map((ind) => (
                <span
                  key={ind}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-neutral-100 border border-neutral-200 rounded-md"
                >
                  {ind}
                  <button
                    type="button"
                    onClick={() =>
                      setPreferredIndustries(
                        preferredIndustries.filter((item) => item !== ind),
                      )
                    }
                  >
                    <X className="w-3 h-3 text-neutral-500" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-neutral-200">
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              Profile saved to Firestore
            </span>
          ) : (
            <span className="text-xs text-neutral-500">
              Saved privately to your account.
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
