'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiArrowRight,
  FiBarChart2,
  FiDownload,
  FiEye,
  FiLock,
  FiRadio,
  FiShield,
  FiZap,
} from 'react-icons/fi';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import Loading from './loading';

type Profile = {
  display_name: string;
  country?: string | null;
  email?: string | null;
  followers?: number | null;
};

type ChartPoint = {
  label: string;
  value: number;
};

type DashboardCard = {
  label: string;
  value: string | number;
  detail: string;
};

type TrackDetail = {
  id?: string;
  name: string;
  artist: string;
  album: string;
  popularity: number;
  explicit: boolean;
  duration_ms: number;
  danceability?: number;
  energy?: number;
  valence?: number;
  tempo?: number;
  acousticness?: number;
  instrumentalness?: number;
  speechiness?: number;
  liveness?: number;
  track_number?: number;
};

type ArtistDetail = {
  id?: string;
  name: string;
  popularity: number;
  followers: number;
  genres: string[];
  image_url?: string | null;
};

type ReportData = {
  report_id: string;
  generated_at: string;
  source: string;
  mode?: string;
  mode_label?: string;
  mode_summary?: string;
  case_signal?: string;
  archetype?: string;
  verdict?: string;
  profile: Profile;
  top_tracks: string[];
  top_artists: string[];
  top_genres: string[];
  track_details?: TrackDetail[];
  artist_details?: ArtistDetail[];
  chart_data?: {
    track_popularity: ChartPoint[];
    track_energy: ChartPoint[];
    artist_popularity: ChartPoint[];
    genre_breakdown: ChartPoint[];
  };
  dashboard_cards?: DashboardCard[];
  insights?: string[];
  recommendations?: string[];
  timeline?: {
    short_term_tracks: string[];
    medium_term_tracks: string[];
    long_term_tracks: string[];
    short_term_artists: string[];
    medium_term_artists: string[];
    long_term_artists: string[];
    overlap_short_medium: number;
    overlap_short_long: number;
    playlist_count: number;
    playlist_track_coverage: number;
  };
  analytics?: {
    avg_popularity?: number;
    avg_energy?: number;
    avg_valence?: number;
    avg_danceability?: number;
    avg_acousticness?: number;
    avg_instrumentalness?: number;
    avg_tempo?: number;
    explicit_ratio?: number;
    genre_spread?: number;
    track_count?: number;
    artist_count?: number;
    mood_index?: number;
    dominant_genre?: string;
    playlist_count?: number;
    playlist_track_coverage?: number;
    overlap_short_medium?: number;
    overlap_short_long?: number;
  };
  threat_level: string;
  emotional_damage_index: number;
  villain_arc_score: number;
  relationship_stability: number;
  roast_summary: string;
  classified_notes: string[];
};

type ModeMeta = {
  key: string;
  label: string;
  summary: string;
  signal: string;
};

type BackendStatus = {
  spotify_ready: boolean;
  spotify_client_id_set: boolean;
  spotify_client_secret_set: boolean;
  spotify_redirect_uri: string;
  frontend_url: string;
  gemini_ready: boolean;
  mode: 'spotify' | 'demo-only';
  login_hint: string;
  available_modes?: ModeMeta[];
  default_mode?: string;
};

const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '');

const fallbackModes: ModeMeta[] = [
  {
    key: 'fbi',
    label: 'FBI Psychological Report',
    summary: 'Classic federal dossier with strong all-purpose roast energy.',
    signal: 'FEDERAL OVERSIGHT',
  },
  {
    key: 'court-case',
    label: 'Court Case Mode',
    summary: 'Playlist as courtroom evidence and dramatic closing argument.',
    signal: 'PLAINTIFF ENERGY',
  },
  {
    key: 'cia-threat',
    label: 'CIA Threat Assessment',
    summary: 'National-security flavored listening profile analysis.',
    signal: 'NATIONAL INTEREST',
  },
  {
    key: 'breakup-survivor',
    label: 'Breakup Survivor Index',
    summary: 'Recovery, relapse, and emotional aftershock mapping.',
    signal: 'EMOTIONAL AFTERMATH',
  },
  {
    key: 'npc-detection',
    label: 'NPC Detection System',
    summary: 'Detects scripted-pattern listening behavior.',
    signal: 'AUTOMATION SUSPECTED',
  },
];

const featureCards = [
  {
    title: 'Spotify Login',
    description: 'OAuth import with top tracks, top artists, and audio feature analysis.',
    icon: FiLock,
  },
  {
    title: 'Multi-Mode Report',
    description: 'Switch between FBI, CIA, Court Case, Breakup, and NPC profiles.',
    icon: FiShield,
  },
  {
    title: 'Graph Dashboard',
    description: 'Chart-ready diagnostics from popularity, energy, genres, and mood signals.',
    icon: FiBarChart2,
  },
  {
    title: 'Gemini Roast',
    description: 'Generative roast with local fallback for stable offline behavior.',
    icon: FiZap,
  },
];

const metricLabels = ['Emotional Damage', 'Villain Arc', 'Relationship Stability'];

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <SpotifyCrimeDashboard />
    </Suspense>
  );
}

function SpotifyCrimeDashboard() {
  const searchParams = useSearchParams();
  const reportKey = searchParams.get('report_key');
  const modeParam = searchParams.get('mode');

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(Boolean(reportKey));
  const [error, setError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendStatus | null>(null);
  const [selectedMode, setSelectedMode] = useState<string>('fbi');

  useEffect(() => {
    let active = true;

    fetch(`${backendUrl}/api/status`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Failed to load backend status (${response.status})`);
        }
        return (await response.json()) as BackendStatus;
      })
      .then((payload) => {
        if (!active) {
          return;
        }
        setBackendStatus(payload);
        if (!modeParam) {
          setSelectedMode(payload.default_mode ?? 'fbi');
        }
      })
      .catch(() => {
        if (active) {
          setBackendStatus(null);
        }
      });

    return () => {
      active = false;
    };
  }, [modeParam]);

  useEffect(() => {
    if (modeParam) {
      setSelectedMode(modeParam);
    }
  }, [modeParam]);

  useEffect(() => {
    if (!reportKey) {
      setReport(null);
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    fetch(`${backendUrl}/api/report/${reportKey}`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Failed to load report (${response.status})`);
        }
        return (await response.json()) as ReportData;
      })
      .then((payload) => {
        if (!active) {
          return;
        }
        setReport(payload);
        if (payload.mode) {
          setSelectedMode(payload.mode);
        }
        setLoading(false);
      })
      .catch((fetchError: unknown) => {
        if (!active) {
          return;
        }
        setReport(null);
        setLoading(false);
        setError(fetchError instanceof Error ? fetchError.message : 'Unable to load report.');
      });

    return () => {
      active = false;
    };
  }, [reportKey]);

  const modes = backendStatus?.available_modes?.length ? backendStatus.available_modes : fallbackModes;
  const selectedModeMeta = modes.find((item) => item.key === selectedMode) ?? modes[0];
  const generateUrl = `${backendUrl}/login?mode=${encodeURIComponent(selectedMode)}`;
  const pdfHref = report ? `${backendUrl}/api/report/${report.report_id}/pdf` : undefined;
  const shareCardHref = report ? `${backendUrl}/api/report/${report.report_id}/share-card.png` : undefined;
  const shareStoryHref = report ? `${backendUrl}/api/report/${report.report_id}/story.png` : undefined;

  const authModeLabel = backendStatus
    ? backendStatus.spotify_ready
      ? 'Spotify login ready'
      : 'Demo fallback active'
    : 'Checking backend';

  const authModeTone = backendStatus?.spotify_ready
    ? 'border-green-400/30 bg-green-400/10 text-green-100'
    : 'border-red-400/30 bg-red-500/10 text-red-100';

  const metrics = useMemo(
    () => [report?.emotional_damage_index ?? 0, report?.villain_arc_score ?? 0, report?.relationship_stability ?? 0],
    [report],
  );

  return (
    <main className="scanlines min-h-screen px-4 py-8 text-[#c7ffd0] sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="panel relative overflow-hidden rounded-3xl border border-green-500/20 px-6 py-8 md:px-10 md:py-12"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(115,255,138,0.14),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(255,95,95,0.08),transparent_25%)]" />
          <div className="relative z-10 grid gap-10 lg:grid-cols-[1.35fr_0.85fr] lg:items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-green-400/30 bg-black/40 px-3 py-1 text-[11px] uppercase tracking-[0.35em] text-green-300/90">
                <FiRadio className="h-3.5 w-3.5" />
                Dark government terminal edition
              </div>
              <h1 className="mt-6 max-w-3xl text-4xl font-black uppercase leading-none text-green-100 sm:text-6xl lg:text-7xl">
                Spotify Crime Report
              </h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-green-200/70 sm:text-base">
                Full surveillance dashboard mode: import as much Spotify context as possible, chart the
                behavior, and generate a mode-specific dossier with recommendations and downloadable PDF.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={generateUrl}
                  className="inline-flex items-center gap-2 rounded-full border border-green-400 bg-green-400 px-5 py-3 text-sm font-semibold text-black transition hover:translate-y-[-1px] hover:bg-green-300"
                >
                  {report ? 'Regenerate Report' : 'Generate Report'}
                  <FiArrowRight />
                </a>
                {report ? (
                  <a
                    href={pdfHref}
                    className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-200 transition hover:border-red-300 hover:bg-red-500/20"
                  >
                    Download PDF
                    <FiDownload />
                  </a>
                ) : null}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
                <div className={`rounded-full border px-3 py-1 uppercase tracking-[0.28em] ${authModeTone}`}>
                  {authModeLabel}
                </div>
                <span className="text-green-200/70">
                  {backendStatus ? backendStatus.login_hint : 'Loading backend status...'}
                </span>
              </div>

              <div className="mt-6 rounded-2xl border border-green-400/15 bg-black/30 p-4">
                <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Report modes</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {modes.map((mode) => {
                    const active = mode.key === selectedMode;
                    return (
                      <button
                        key={mode.key}
                        type="button"
                        onClick={() => setSelectedMode(mode.key)}
                        className={`rounded-xl border px-3 py-3 text-left transition ${
                          active
                            ? 'border-green-300 bg-green-400/12 text-green-100'
                            : 'border-green-400/20 bg-black/20 text-green-200/80 hover:border-green-300/40'
                        }`}
                      >
                        <p className="text-xs font-bold uppercase tracking-[0.2em]">{mode.label}</p>
                        <p className="mt-1 text-xs leading-5 text-inherit/80">{mode.summary}</p>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs leading-5 text-green-200/60">
                  Select a mode first, then generate the report. The active report will not switch until you hit the generate button.
                </p>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {featureCards.map((card, index) => {
                  const Icon = card.icon;
                  return (
                    <motion.div
                      key={card.title}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.09 * index, duration: 0.35 }}
                      className="panel-strong rounded-2xl p-4"
                    >
                      <Icon className="h-5 w-5 text-green-300" />
                      <h2 className="mt-3 text-sm font-bold uppercase tracking-[0.2em] text-green-100">
                        {card.title}
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-green-200/65">{card.description}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="panel-strong relative overflow-hidden rounded-3xl border border-green-400/25 p-5 shadow-glow">
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-green-400/70 to-transparent" />
              <div className="flex items-center justify-between gap-4 border-b border-green-400/15 pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.45em] text-green-300/70">Terminal status</p>
                  <h2 className="mt-2 text-xl font-bold uppercase tracking-[0.18em] text-green-100">Live surveillance feed</h2>
                </div>
                <div className="rounded-full border border-green-400/25 bg-green-400/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-green-200">
                  {reportKey ? 'Report attached' : 'Awaiting subject'}
                </div>
              </div>

              <div className="mt-5 space-y-4 text-sm text-green-200/80">
                <StatLine label="Backend" value={backendUrl} />
                <StatLine label="Selected Mode" value={selectedModeMeta?.label ?? selectedMode} />
                <StatLine
                  label="Mode Signal"
                  value={report?.case_signal ?? selectedModeMeta?.signal ?? 'Pending'}
                />
                <StatLine
                  label="Session"
                  value={
                    report
                      ? report.source === 'spotify'
                        ? 'Spotify import successful'
                        : `Fallback source: ${report.source}`
                      : backendStatus?.spotify_ready
                        ? 'Waiting for Spotify callback'
                        : 'Demo-only until credentials are set'
                  }
                />
                <StatLine label="Cursor" value="active_" className="blink" />
              </div>

              <div className="mt-6 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-4 text-sm text-red-100">
                <p className="uppercase tracking-[0.35em] text-red-200/80">Warning</p>
                <p className="mt-2 leading-6 text-red-50/85">
                  Satire project. Metrics are derived from audio features and popularity signals, not a real
                  mental health diagnosis.
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="panel rounded-3xl p-6"
          >
            <div className="flex items-center justify-between gap-4 border-b border-green-400/15 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.45em] text-green-300/65">Report feed</p>
                <h2 className="mt-2 text-2xl font-bold uppercase tracking-[0.16em] text-green-100">Classified dossier</h2>
              </div>
              <div className="rounded-full border border-green-400/20 px-3 py-1 text-xs uppercase tracking-[0.3em] text-green-200/80">
                {report ? report.threat_level : 'No report loaded'}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 rounded-2xl border border-green-400/20 bg-black/30 p-6"
                >
                  <p className="text-sm uppercase tracking-[0.35em] text-green-300/70">Fetching report</p>
                  <div className="mt-4 space-y-3 text-sm text-green-200/75">
                    <p>Ingesting audio features and popularity vectors.</p>
                    <p>Computing mode-specific behavioral profile.</p>
                    <p>Generating roast, charts, and recommendation stack.</p>
                    <p className="blink">Preparing dashboard payload_</p>
                  </div>
                </motion.div>
              ) : report ? (
                <motion.div
                  key={report.report_id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-6 space-y-5"
                >
                  <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
                    <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Case profile</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <DetailPill label="Mode" value={report.mode_label ?? selectedModeMeta?.label ?? report.mode ?? 'Unknown'} />
                      <DetailPill label="Case Signal" value={report.case_signal ?? 'Unknown'} />
                      <DetailPill label="Archetype" value={report.archetype ?? 'Unknown'} />
                      <DetailPill label="Verdict" value={report.verdict ?? 'Unknown'} />
                    </div>
                    <p className="mt-4 text-sm leading-7 text-green-100/85">{report.mode_summary}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {metricLabels.map((label, index) => (
                      <MetricCard key={label} label={label} value={metrics[index]} />
                    ))}
                  </div>

                  {report.dashboard_cards?.length ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {report.dashboard_cards.map((card) => (
                        <div key={card.label} className="rounded-2xl border border-green-400/15 bg-black/30 p-4">
                          <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/60">{card.label}</p>
                          <p className="mt-2 text-2xl font-black text-green-100">{card.value}</p>
                          <p className="mt-2 text-xs leading-5 text-green-200/70">{card.detail}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="grid gap-4 xl:grid-cols-2">
                    <ChartPanel title="Track Popularity" data={report.chart_data?.track_popularity ?? []} variant="bar" />
                    <ChartPanel title="Track Energy (%)" data={report.chart_data?.track_energy ?? []} variant="line" />
                    <ChartPanel title="Artist Popularity" data={report.chart_data?.artist_popularity ?? []} variant="bar" />
                    <ChartPanel title="Genre Breakdown" data={report.chart_data?.genre_breakdown ?? []} variant="pie" />
                  </div>

                  <RadarPanel analytics={report.analytics} />

                  <div className="grid gap-4 xl:grid-cols-2">
                    <ReportList title="Top Tracks" items={report.top_tracks} />
                    <ReportList title="Top Artists" items={report.top_artists} />
                    <ReportList title="Top Genres" items={report.top_genres} />
                    <AnalyticsPanel analytics={report.analytics} />
                  </div>

                  <DetailedTrackTable tracks={report.track_details ?? []} />

                  <div className="grid gap-4 xl:grid-cols-2">
                    <TextBlock title="Insights" lines={report.insights ?? []} />
                    <TextBlock title="Recommendations" lines={report.recommendations ?? []} />
                  </div>

                  {report.timeline ? <TimelinePanel timeline={report.timeline} /> : null}

                  <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
                    <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Roast summary</p>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-green-100/90">{report.roast_summary}</p>
                  </div>

                  <TextBlock title="Classified Notes" lines={report.classified_notes} />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <a
                      href={`${backendUrl}/api/report/${report.report_id}/pdf`}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-100 transition hover:border-red-300 hover:bg-red-500/20"
                    >
                      <FiDownload />
                      Download FBI PDF
                    </a>
                      {shareCardHref ? (
                        <a
                          href={shareCardHref}
                          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-green-400/20 bg-green-400/10 px-4 py-3 text-sm font-semibold text-green-100 transition hover:border-green-400 hover:bg-green-400/15"
                        >
                          <FiEye />
                          Download PNG Card
                        </a>
                      ) : null}
                      {shareStoryHref ? (
                        <a
                          href={shareStoryHref}
                          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-green-400/20 bg-green-400/10 px-4 py-3 text-sm font-semibold text-green-100 transition hover:border-green-400 hover:bg-green-400/15"
                        >
                          <FiShield />
                          Download Story Layout
                        </a>
                      ) : null}
                      <a
                        href={generateUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-green-400/20 bg-black/30 px-4 py-3 text-sm font-semibold text-green-100 transition hover:border-green-400 hover:bg-green-400/15"
                      >
                        <FiArrowRight />
                        Generate Report
                      </a>
                  </div>
                </motion.div>
              ) : (
                <div className="mt-6 rounded-2xl border border-green-400/20 bg-black/30 p-6 text-sm leading-7 text-green-200/75">
                  <p>
                      Pick a mode, then generate the report. The backend will send you through Spotify OAuth and redirect back with a report key when analysis is complete.
                  </p>
                  <p className="mt-3 text-green-200/60">
                    Current mode: {backendStatus?.mode ?? 'unknown'}. If this says demo-only, configure Spotify credentials
                    in backend .env first.
                  </p>
                  {error ? (
                    <p className="mt-4 rounded-xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-red-100">{error}</p>
                  ) : null}
                </div>
              )}
            </AnimatePresence>
          </motion.div>

          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="panel rounded-3xl p-6"
          >
            <p className="text-[10px] uppercase tracking-[0.45em] text-green-300/65">Operator panel</p>
            <div className="mt-4 space-y-4">
              {modes.map((mode) => (
                <ModeCard key={mode.key} title={mode.label} description={mode.summary} signal={mode.signal} />
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-green-400/15 bg-black/30 p-5">
              <div className="flex items-center gap-3 text-green-300">
                <FiEye />
                <p className="text-xs uppercase tracking-[0.35em]">Deployment notes</p>
              </div>
              <p className="mt-3 text-sm leading-7 text-green-200/75">
                Frontend on Vercel, backend on Render, then set the deployed backend URL in frontend env and Spotify callback URL.
                Every mode shares the same auth flow but generates different report intelligence.
              </p>
            </div>
          </motion.aside>
        </section>
      </div>
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-4">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/60">{label}</p>
      <p className="mt-2 text-2xl font-black text-green-100">{value}</p>
    </div>
  );
}

function DetailPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-green-400/15 bg-black/40 px-3 py-3">
      <p className="text-[10px] uppercase tracking-[0.32em] text-green-300/60">{label}</p>
      <p className="mt-1 text-sm font-semibold text-green-100">{value}</p>
    </div>
  );
}

function StatLine({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex items-start justify-between gap-6 rounded-2xl border border-green-400/15 bg-black/30 px-4 py-3">
      <span className="uppercase tracking-[0.3em] text-green-300/70">{label}</span>
      <span className={className}>{value}</span>
    </div>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">{title}</p>
      <ul className="mt-3 space-y-2 text-sm text-green-100/90">
        {items.length > 0 ? (
          items.map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-green-300 shadow-[0_0_10px_rgba(115,255,138,0.8)]" />
              <span>{item}</span>
            </li>
          ))
        ) : (
          <li className="text-green-200/60">No data detected.</li>
        )}
      </ul>
    </div>
  );
}

function ChartPanel({
  title,
  data,
  variant,
}: {
  title: string;
  data: ChartPoint[];
  variant: 'bar' | 'line' | 'pie';
}) {
  const tooltipStyle = {
    backgroundColor: 'rgba(2, 8, 4, 0.96)',
    border: '1px solid rgba(115, 255, 138, 0.22)',
    borderRadius: '14px',
    color: '#d8ffe1',
  } as const;

  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">{title}</p>
      <div className="mt-3 h-[240px] w-full">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            {variant === 'bar' ? (
              <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
                <CartesianGrid stroke="rgba(115,255,138,0.10)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#a6d7ae', fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tick={{ fill: '#a6d7ae', fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" fill="#73ff8a" radius={[8, 8, 0, 0]} />
              </BarChart>
            ) : variant === 'line' ? (
              <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
                <CartesianGrid stroke="rgba(115,255,138,0.10)" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: '#a6d7ae', fontSize: 10 }} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fill: '#a6d7ae', fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="value" stroke="#73ff8a" strokeWidth={2.5} dot={{ r: 3, fill: '#73ff8a' }} />
              </LineChart>
            ) : (
              <PieChart>
                <Tooltip contentStyle={tooltipStyle} />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                outerRadius={75}
                innerRadius={35}
                  paddingAngle={4}
                label={{ fill: '#a6d7ae', fontSize: 10 }}
                >
                  {data.map((entry, index) => {
                    const colors = ['#73ff8a', '#b6ff9f', '#4fe47d', '#8eeeb5', '#d3ffe0', '#5ad97a'];
                    return <Cell key={entry.label} fill={colors[index % colors.length]} />;
                  })}
                </Pie>
              </PieChart>
            )}
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-green-200/60">Chart data unavailable.</p>
        )}
      </div>
    </div>
  );
}

function RadarPanel({ analytics }: { analytics?: ReportData['analytics'] }) {
  if (!analytics) {
    return null;
  }

  const radarData = [
    { metric: 'Energy', value: Math.max(0, Math.min((analytics.avg_energy ?? 0) * 100, 100)) },
    { metric: 'Valence', value: Math.max(0, Math.min((analytics.avg_valence ?? 0) * 100, 100)) },
    { metric: 'Dance', value: Math.max(0, Math.min((analytics.avg_danceability ?? 0) * 100, 100)) },
    { metric: 'Acoustic', value: Math.max(0, Math.min((analytics.avg_acousticness ?? 0) * 100, 100)) },
    { metric: 'Instrumental', value: Math.max(0, Math.min((analytics.avg_instrumentalness ?? 0) * 100, 100)) },
    { metric: 'Mood', value: Math.max(0, Math.min(analytics.mood_index ?? 0, 100)) },
  ];

  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Listener signature</p>
      <div className="mt-3 h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData}>
            <PolarGrid stroke="rgba(115,255,138,0.16)" />
            <PolarAngleAxis dataKey="metric" tick={{ fill: '#a6d7ae', fontSize: 11 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#8ebf95', fontSize: 10 }} />
            <Radar dataKey="value" stroke="#73ff8a" fill="#73ff8a" fillOpacity={0.18} strokeWidth={2} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(2, 8, 4, 0.96)',
                border: '1px solid rgba(115, 255, 138, 0.22)',
                borderRadius: '14px',
                color: '#d8ffe1',
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function AnalyticsPanel({ analytics }: { analytics?: ReportData['analytics'] }) {
  if (!analytics) {
    return (
      <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
        <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Analytics snapshot</p>
        <p className="mt-3 text-sm text-green-200/60">Analytics not available for this report.</p>
      </div>
    );
  }

  const rows = [
    ['Avg Popularity', analytics.avg_popularity],
    ['Avg Energy', analytics.avg_energy],
    ['Avg Valence', analytics.avg_valence],
    ['Avg Danceability', analytics.avg_danceability],
    ['Avg Acousticness', analytics.avg_acousticness],
    ['Avg Instrumentalness', analytics.avg_instrumentalness],
    ['Avg Tempo', analytics.avg_tempo],
    ['Explicit Ratio %', analytics.explicit_ratio],
    ['Mood Index', analytics.mood_index],
    ['Playlist Count', analytics.playlist_count],
    ['Playlist Track Coverage', analytics.playlist_track_coverage],
    ['Short-Medium Overlap', analytics.overlap_short_medium],
    ['Short-Long Overlap', analytics.overlap_short_long],
    ['Dominant Genre', analytics.dominant_genre],
  ];

  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Analytics snapshot</p>
      <div className="mt-3 space-y-2 text-sm text-green-100/90">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 border-b border-green-400/10 pb-2">
            <span className="text-green-200/75">{label}</span>
            <span className="font-semibold">{value ?? 'n/a'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimelinePanel({ timeline }: { timeline: NonNullable<ReportData['timeline']> }) {
  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Timeline intelligence</p>
      <div className="mt-3 grid gap-4 xl:grid-cols-2">
        <ReportList title="Short Term Tracks" items={timeline.short_term_tracks} />
        <ReportList title="Medium Term Tracks" items={timeline.medium_term_tracks} />
        <ReportList title="Long Term Tracks" items={timeline.long_term_tracks} />
        <ReportList title="Long Term Artists" items={timeline.long_term_artists} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Playlists" value={timeline.playlist_count} />
        <MetricCard label="Playlist Coverage" value={timeline.playlist_track_coverage} />
        <MetricCard label="Short-Medium Overlap" value={timeline.overlap_short_medium} />
        <MetricCard label="Short-Long Overlap" value={timeline.overlap_short_long} />
      </div>
    </div>
  );
}

function DetailedTrackTable({ tracks }: { tracks: TrackDetail[] }) {
  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">Track diagnostics</p>
      <div className="mt-3 overflow-x-auto">
        <table className="min-w-full text-left text-xs text-green-100/90">
          <thead className="text-green-300/70">
            <tr>
              <th className="px-2 py-2">Track</th>
              <th className="px-2 py-2">Artist</th>
              <th className="px-2 py-2">Popularity</th>
              <th className="px-2 py-2">Energy</th>
              <th className="px-2 py-2">Valence</th>
              <th className="px-2 py-2">Tempo</th>
            </tr>
          </thead>
          <tbody>
            {tracks.length ? (
              tracks.slice(0, 10).map((track) => (
                <tr key={`${track.id ?? track.name}-${track.artist}`} className="border-t border-green-400/10">
                  <td className="px-2 py-2">{track.name}</td>
                  <td className="px-2 py-2">{track.artist}</td>
                  <td className="px-2 py-2">{track.popularity}</td>
                  <td className="px-2 py-2">{track.energy ?? 'n/a'}</td>
                  <td className="px-2 py-2">{track.valence ?? 'n/a'}</td>
                  <td className="px-2 py-2">{track.tempo ?? 'n/a'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-2 py-3 text-green-200/60" colSpan={6}>
                  No detailed tracks available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TextBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-5">
      <p className="text-[10px] uppercase tracking-[0.35em] text-green-300/65">{title}</p>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-green-200/80">
        {lines.length ? (
          lines.map((line) => (
            <li key={line} className="flex gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-green-300 shadow-[0_0_10px_rgba(115,255,138,0.85)]" />
              <span>{line}</span>
            </li>
          ))
        ) : (
          <li className="text-green-200/60">No items available.</li>
        )}
      </ul>
    </div>
  );
}

function ModeCard({ title, description, signal }: { title: string; description: string; signal: string }) {
  return (
    <div className="rounded-2xl border border-green-400/15 bg-black/30 p-4 transition hover:border-green-400/35 hover:bg-green-400/5">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-green-100">{title}</p>
      <p className="mt-2 text-sm leading-6 text-green-200/70">{description}</p>
      <p className="mt-3 text-[10px] uppercase tracking-[0.3em] text-green-300/60">{signal}</p>
    </div>
  );
}
