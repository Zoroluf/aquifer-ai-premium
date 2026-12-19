import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BrainCircuit,
  FileText,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Mic,
  ShieldAlert,
  SlidersHorizontal,
  TrendingDown,
  X,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { DemoBanner } from '../common/DemoBanner';
import { LoadingState } from '../common/LoadingState';
import { ErrorState } from '../common/ErrorState';
import { OverviewView } from './OverviewView';
import { VoiceModeOverlay } from './VoiceModeOverlay';
import { fetchDashboard, isLiveApiConfigured } from '../../services/api';
import { cn } from '../../utils/cn';
import type { ChatMessage, DashboardPayload, DashboardTab } from '../../types/aquifer';

const MapView = lazy(() => import('./MapView').then((m) => ({ default: m.MapView })));
const ForecastView = lazy(() => import('./ForecastView').then((m) => ({ default: m.ForecastView })));
const SimulatorView = lazy(() => import('./SimulatorView').then((m) => ({ default: m.SimulatorView })));
const ContaminationView = lazy(() =>
  import('./ContaminationView').then((m) => ({ default: m.ContaminationView })),
);
const AssistantView = lazy(() => import('./AssistantView').then((m) => ({ default: m.AssistantView })));
const ReportsAlertsView = lazy(() =>
  import('./ReportsAlertsView').then((m) => ({ default: m.ReportsAlertsView })),
);

const NAV_ITEMS: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Groundwater Map', icon: MapIcon },
  { id: 'forecast', label: 'Forecasting Lab', icon: TrendingDown },
  { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
  { id: 'contamination', label: 'Contamination', icon: ShieldAlert },
  { id: 'assistant', label: 'AI Assistant', icon: BrainCircuit },
  { id: 'reports', label: 'Reports & Alerts', icon: FileText },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content: isLiveApiConfigured()
      ? 'Welcome to AQUIFER AI. Connected mode is enabled via your configured proxy. Ask about groundwater conditions in Al Dhafra, priority monitoring wells, salinity trends, or What-If scenarios.'
      : 'Welcome to AQUIFER AI. I can summarise groundwater conditions across Al Dhafra, identify priority monitoring wells, explain salinity trends, or discuss What-If extraction scenarios. Note: replies currently draw from clearly labeled SIMULATED demonstration data until VITE_USE_LIVE_API=true is configured with your proxy.',
    sources: [isLiveApiConfigured() ? 'AQUIFER AI Live Proxy' : 'AQUIFER AI Demo Knowledge Layer'],
    timestamp: 'Ready',
    mode: 'text',
    isDemo: !isLiveApiConfigured(),
  },
];

interface DashboardLayoutProps {
  initialTab: DashboardTab;
  initialVoiceOpen?: boolean;
  onBackToStory: () => void;
}

export function DashboardLayout({
  initialTab,
  initialVoiceOpen = false,
  onBackToStory,
}: DashboardLayoutProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(initialVoiceOpen);
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [isDemo, setIsDemo] = useState(true);
  const [apiError, setApiError] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);

  const loadData = async () => {
    setLoading(true);
    const res = await fetchDashboard();
    setData(res.data);
    setIsDemo(res.isDemo);
    setApiError(res.error);
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialVoiceOpen) setVoiceOpen(true);
  }, [initialVoiceOpen]);

  const handleVoiceTurn = (
    userText: string,
    aiText: string,
    sources: string[],
    turnIsDemo: boolean,
  ) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [
      ...prev,
      { id: `uv-${Date.now()}`, role: 'user', content: userText, timestamp: now, mode: 'voice' },
      {
        id: `av-${Date.now() + 1}`,
        role: 'assistant',
        content: aiText,
        sources,
        timestamp: now,
        mode: 'voice',
        isDemo: turnIsDemo,
      },
    ]);
  };

  return (
    <div className="flex min-h-screen bg-midnight text-ice">
      {/* Subtle atmospheric background */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse at 18% 0%, rgba(20, 184, 166, 0.11) 0%, transparent 48%), radial-gradient(ellipse at 92% 90%, rgba(34, 211, 238, 0.08) 0%, transparent 48%)',
        }}
      />

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-white/[0.08] bg-abyss/95 backdrop-blur-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
          <button onClick={onBackToStory} className="text-left focus:outline-none" aria-label="Return to landing story">
            <BrandMark />
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-mist hover:text-ice"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-all',
                  active
                    ? 'border border-cyanElectric/35 bg-gradient-to-r from-cyanElectric/15 to-emeraldGlow/10 text-ice font-medium shadow-[0_6px_24px_-12px_rgba(34,211,238,0.4)]'
                    : 'border border-transparent text-mist hover:bg-white/[0.04] hover:text-ice',
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-cyanElectric' : 'text-dim')} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Voice Mode CTA & Return link */}
        <div className="space-y-2.5 border-t border-white/[0.08] p-4">
          <button
            onClick={() => setVoiceOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyanElectric/40 bg-cyanElectric/12 px-4 py-2.5 font-mono text-[11px] tracking-[0.14em] text-cyanElectric uppercase transition hover:bg-cyanElectric/22"
          >
            <Mic className="h-4 w-4" /> Voice Mode
          </button>
          <button
            onClick={onBackToStory}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-mist uppercase transition hover:border-white/25 hover:text-ice"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Cinematic Story
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-midnight/80 px-5 py-3.5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-ice lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <DemoBanner isDemo={isDemo} error={apiError} compact className="sm:hidden" />
            <DemoBanner isDemo={isDemo} error={apiError} className="hidden sm:flex" />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('reports')}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-abyss/70 text-mist transition hover:border-cyanElectric/45 hover:text-cyanElectric"
              aria-label="View alerts"
            >
              <Bell className="h-4 w-4" />
              {data && data.metrics.activeAlerts > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-400" />
              )}
            </button>
            <button
              onClick={() => setVoiceOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-cyanElectric/35 bg-cyanElectric/10 px-4 py-1.5 font-mono text-[10px] tracking-[0.14em] text-cyanElectric uppercase transition hover:bg-cyanElectric/20"
            >
              <Mic className="h-3.5 w-3.5" /> Speak
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-5 sm:p-8 lg:p-10">
          {loading || !data ? (
            <LoadingState />
          ) : !data.wells.length ? (
            <ErrorState message="No monitoring station telemetry returned." onRetry={() => void loadData()} />
          ) : (
            <Suspense fallback={<LoadingState label="Loading intelligence module..." />}>
              {activeTab === 'overview' && (
                <OverviewView data={data} onNavigateTab={setActiveTab} />
              )}
              {activeTab === 'map' && (
                <MapView wells={data.wells} wasteSites={data.wasteSites} zones={data.zones} />
              )}
              {activeTab === 'forecast' && <ForecastView wells={data.wells} />}
              {activeTab === 'simulator' && <SimulatorView wells={data.wells} />}
              {activeTab === 'contamination' && <ContaminationView sites={data.wasteSites} />}
              {activeTab === 'assistant' && (
                <AssistantView
                  messages={messages}
                  onAddMessage={(m) => setMessages((prev) => [...prev, m])}
                  onOpenVoiceMode={() => setVoiceOpen(true)}
                />
              )}
              {activeTab === 'reports' && (
                <ReportsAlertsView alerts={data.alerts} reports={data.reports} />
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Dedicated Fullscreen Voice Mode */}
      <VoiceModeOverlay
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onConversationTurn={handleVoiceTurn}
      />
    </div>
  );
}
