import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppLayout, type NavSection } from './components/AppLayout';
import { AuthGateView } from './components/AuthGateView';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  markNotificationRead,
  subscribeUserApplications,
  subscribeUserNotifications,
  subscribeUserOpportunities,
  subscribeUserScans,
} from './services/firestoreService';
import type {
  ApplicationRecord,
  DiscoverOpportunityTemplate,
  FraudScanRecord,
  SavedOpportunityRecord,
  UserNotificationRecord,
} from './types/jevild';
import { AnalyticsView } from './views/AnalyticsView';
import { ApplicationsView } from './views/ApplicationsView';
import { CalendarView } from './views/CalendarView';
import { DashboardView } from './views/DashboardView';
import { DiscoverView } from './views/DiscoverView';
import { ProfileView } from './views/ProfileView';
import { SafetyCentreView } from './views/SafetyCentreView';
import { SavedOpportunitiesView } from './views/SavedOpportunitiesView';
import { SettingsView } from './views/SettingsView';

function JevildWorkspace() {
  const { user, authReady, profile, authError, signInWithGoogle, signOutUser } =
    useAuth();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [scans, setScans] = useState<FraudScanRecord[]>([]);
  const [opportunities, setOpportunities] = useState<SavedOpportunityRecord[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [notifications, setNotifications] = useState<UserNotificationRecord[]>([]);

  const [selectedScan, setSelectedScan] = useState<FraudScanRecord | null>(null);
  const [prefillContent, setPrefillContent] = useState<string | undefined>(undefined);
  const [prefillUrl, setPrefillUrl] = useState<string | undefined>(undefined);

  // Support deep-linking from Chrome Extension (?section=safety-centre&url=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sec = params.get('section') as NavSection | null;
    const url = params.get('url');
    const title = params.get('title');
    const summary = params.get('summary');
    const validSections: NavSection[] = [
      'dashboard',
      'discover',
      'safety-centre',
      'saved',
      'applications',
      'calendar',
      'analytics',
      'profile',
      'settings',
    ];
    if (sec && validSections.includes(sec)) {
      setActiveSection(sec);
    }
    if (url || summary) {
      setPrefillUrl(url || '');
      if (summary) {
        setPrefillContent(`${title ? `${title}\n\n` : ''}${summary}`);
      }
    }
    if (sec || url || summary) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setScans([]);
      setOpportunities([]);
      setApplications([]);
      setNotifications([]);
      return;
    }

    const unsubScans = subscribeUserScans(user.uid, (items) => {
      setScans(items);
    });
    const unsubOpps = subscribeUserOpportunities(user.uid, (items) => {
      setOpportunities(items);
    });
    const unsubApps = subscribeUserApplications(user.uid, (items) => {
      setApplications(items);
    });
    const unsubNotifs = subscribeUserNotifications(user.uid, (items) => {
      setNotifications(items);
    });

    return () => {
      unsubScans();
      unsubOpps();
      unsubApps();
      unsubNotifs();
    };
  }, [authReady, user]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-sm text-neutral-600">Loading Jevild workspace...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthGateView onSignIn={signInWithGoogle} authError={authError} />;
  }

  const handleOpenScan = (scan: FraudScanRecord) => {
    setSelectedScan(scan);
    setActiveSection('safety-centre');
  };

  const handleScanDiscoverOpportunity = (opp: DiscoverOpportunityTemplate) => {
    setSelectedScan(null);
    setPrefillContent(
      `${opp.title} — ${opp.company}\nLocation: ${opp.location} (${opp.workMode})\nOfficial Portal: ${opp.portalUrl}\n\n${opp.description}`,
    );
    setPrefillUrl(opp.portalUrl);
    setActiveSection('safety-centre');
  };

  const handleScanText = (content: string, url: string) => {
    setSelectedScan(null);
    setPrefillContent(content);
    setPrefillUrl(url);
    setActiveSection('safety-centre');
  };

  return (
    <AppLayout
      activeSection={activeSection}
      onNavigate={setActiveSection}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      scans={scans}
      opportunities={opportunities}
      applications={applications}
      onSelectScan={handleOpenScan}
      userDisplayName={profile?.displayName || user.displayName || 'Jevild User'}
      userEmail={profile?.email || user.email || ''}
      notifications={notifications}
      onMarkNotificationRead={(id) => void markNotificationRead(id)}
      onSignOut={() => void signOutUser()}
    >
      {activeSection === 'dashboard' && (
        <DashboardView
          displayName={profile?.displayName || user.displayName || 'there'}
          scans={scans}
          opportunities={opportunities}
          applications={applications}
          searchQuery={searchQuery}
          onNavigate={setActiveSection}
          onSelectScan={handleOpenScan}
        />
      )}

      {activeSection === 'discover' && (
        <DiscoverView
          opportunities={opportunities}
          searchQuery={searchQuery}
          onScanOpportunity={handleScanDiscoverOpportunity}
          onOpenProfile={() => setActiveSection('profile')}
        />
      )}

      {activeSection === 'safety-centre' && (
        <SafetyCentreView
          scans={scans}
          opportunities={opportunities}
          selectedScan={selectedScan}
          onSelectScan={setSelectedScan}
          prefillContent={prefillContent}
          prefillUrl={prefillUrl}
          onClearPrefill={() => {
            setPrefillContent(undefined);
            setPrefillUrl(undefined);
          }}
        />
      )}

      {activeSection === 'saved' && (
        <SavedOpportunitiesView
          opportunities={opportunities}
          applications={applications}
          searchQuery={searchQuery}
          onScanText={handleScanText}
          onOpenApplications={() => setActiveSection('applications')}
        />
      )}

      {activeSection === 'applications' && (
        <ApplicationsView
          applications={applications}
          opportunities={opportunities}
          searchQuery={searchQuery}
          onOpenSaved={() => setActiveSection('saved')}
        />
      )}

      {activeSection === 'calendar' && (
        <CalendarView opportunities={opportunities} applications={applications} />
      )}

      {activeSection === 'analytics' && (
        <AnalyticsView
          scans={scans}
          opportunities={opportunities}
          applications={applications}
        />
      )}

      {activeSection === 'profile' && <ProfileView />}

      {activeSection === 'settings' && <SettingsView />}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <JevildWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
