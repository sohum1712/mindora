import Navigation from '@/components/Navigation';
import { API_BASE_URL } from '@/config';
import { authHeaders } from '@/utils/session';
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from "recharts";
import { Download, ArrowLeft, RefreshCw, Users, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

// ─── Types ─────────────────────────────────────────────────────────────────────

type Modality = "Text-only" | "Voice-only" | "Voice with Avatar";

interface ModalityStats {
  mean: number | null;
  sd:   number | null;
  n:    number;
}

interface CompositeBlock {
  empathy_social_presence: ModalityStats;
  stigma_reduction:        ModalityStats;
  help_seeking_intention:  ModalityStats;
  usability:               ModalityStats;
}

interface AnalyticsPayload {
  success: boolean;
  total:   number;
  byModality: Record<Modality, CompositeBlock>;
  overall:    CompositeBlock;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MODALITIES: Modality[] = ["Text-only", "Voice-only", "Voice with Avatar"];

const COMPOSITES: { key: keyof CompositeBlock; label: string; description: string }[] = [
  { key: "empathy_social_presence", label: "Empathy & Social Presence", description: "Mean of Q3 + Q4" },
  { key: "stigma_reduction",        label: "Stigma Reduction",          description: "Mean of Q5 + Q6" },
  { key: "help_seeking_intention",  label: "Help-Seeking Intention",    description: "Mean of Q7 + Q8" },
  { key: "usability",               label: "Usability & Naturalness",   description: "Mean of Q2 + Q9" },
];

const MODALITY_COLORS: Record<Modality, string> = {
  "Text-only":          "#6B7280",
  "Voice-only":         "#6366F1",
  "Voice with Avatar":  "#121214",
};

const MODALITY_SHORT: Record<Modality, string> = {
  "Text-only":         "Text",
  "Voice-only":        "Voice",
  "Voice with Avatar": "Avatar",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(v: number | null, decimals = 2): string {
  return v == null ? "—" : v.toFixed(decimals);
}

// Build data array for recharts grouped bar chart
function buildChartData(byModality: Record<Modality, CompositeBlock>) {
  return COMPOSITES.map(({ key, label }) => {
    const row: Record<string, string | number> = { name: label };
    for (const mod of MODALITIES) {
      row[MODALITY_SHORT[mod]] = byModality[mod][key].mean ?? 0;
    }
    return row;
  });
}

// ─── Custom tooltip ───────────────────────────────────────────────────────────

interface TooltipProps {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-background border border-border rounded-xl p-3 shadow-xl text-sm min-w-[140px]">
      <p className="font-semibold mb-2 text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}</span>
          </div>
          <span className="font-semibold tabular-nums">{p.value.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FeedbackAnalytics() {
  const navigate = useNavigate();
  const apiBase = API_BASE_URL;

  const [data, setData]       = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // ── Fetch analytics ────────────────────────────────────────────────────────
  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/feedback/analytics`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const json: AnalyticsPayload = await res.json();
      setData(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalytics(); }, []);

  // ── CSV export ─────────────────────────────────────────────────────────────
  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch(`${apiBase}/feedback/export.csv`, { headers: authHeaders() });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = "mindora_pilot_feedback.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("CSV export failed. Check that the server is running.");
    } finally {
      setExporting(false);
    }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-mindora-surface to-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <RefreshCw className="w-10 h-10 animate-spin text-mindora-primary mx-auto" />
          <p className="text-muted-foreground text-sm">Loading analytics…</p>
        </div>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-mindora-surface to-background flex items-center justify-center p-4">
        <div className="text-center max-w-sm space-y-4">
          <p className="text-red-400 font-medium">{error ?? "Unknown error"}</p>
          <Button onClick={fetchAnalytics} variant="outline">Retry</Button>
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  const chartData = buildChartData(data.byModality);

  // Per-modality n for header chips
  const nByModality: Record<Modality, number> = {
    "Text-only":         data.byModality["Text-only"].empathy_social_presence.n,
    "Voice-only":        data.byModality["Voice-only"].empathy_social_presence.n,
    "Voice with Avatar": data.byModality["Voice with Avatar"].empathy_social_presence.n,
  };

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />

      <div className="m-panel space-y-10">

        {/* ── Title row ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-mindora-primary mb-1">
              Pilot Study · N = {data.total}
            </p>
            <h1 className="m-title">Feedback Analytics</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Descriptive statistics by modality condition. All composites on a 1–5 scale.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAnalytics}
              className="gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={handleExport}
              disabled={exporting}
              className="bg-mindora-primary hover:bg-mindora-primary/90 text-white gap-1.5"
            >
              {exporting
                ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                : <Download className="w-3.5 h-3.5" />}
              Export CSV
            </Button>
          </div>
        </motion.div>

        {/* ── Sample size chips ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-3"
        >
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-border/40 bg-white/5 text-sm">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="font-semibold">Total N = {data.total}</span>
          </div>
          {MODALITIES.map((mod) => (
            <div
              key={mod}
              className="flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium"
              style={{ borderColor: MODALITY_COLORS[mod], color: MODALITY_COLORS[mod], background: MODALITY_COLORS[mod] + "18" }}
            >
              <span className="w-2 h-2 rounded-full inline-block" style={{ background: MODALITY_COLORS[mod] }} />
              {mod} · n = {nByModality[mod]}
            </div>
          ))}
        </motion.div>

        {/* ── Bar chart ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="w-4 h-4 text-mindora-primary" />
                Composite Scores by Modality
              </CardTitle>
              <CardDescription>Mean values (1–5 scale) · Avatar bars tend highest per MSA framework prediction</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 8 }} barCategoryGap="28%">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    width={80}
                  />
                  <YAxis
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ReferenceLine y={3} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" label={{ value: "Neutral (3)", position: "insideTopRight", fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Legend
                    iconType="square"
                    iconSize={10}
                    wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
                  />
                  {MODALITIES.map((mod) => (
                    <Bar
                      key={mod}
                      dataKey={MODALITY_SHORT[mod]}
                      fill={MODALITY_COLORS[mod]}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Descriptive stats table ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="">
            <CardHeader>
              <CardTitle className="text-base">
                Table X — Descriptive Statistics by Modality Condition (1–5 Scale)
              </CardTitle>
              <CardDescription>
                Values shown as <strong>Mean (SD)</strong>. Higher scores indicate more positive ratings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border/30">
                      <th className="text-left py-3 pr-4 font-semibold text-foreground min-w-[180px]">Measure</th>
                      {MODALITIES.map((mod) => (
                        <th key={mod} className="text-center py-3 px-3 font-semibold min-w-[130px]" style={{ color: MODALITY_COLORS[mod] }}>
                          {mod}
                          <span className="block text-xs font-normal text-muted-foreground">n = {nByModality[mod]}</span>
                        </th>
                      ))}
                      <th className="text-center py-3 px-3 font-semibold text-foreground min-w-[130px]">
                        Overall
                        <span className="block text-xs font-normal text-muted-foreground">N = {data.total}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPOSITES.map(({ key, label, description }, i) => (
                      <tr
                        key={key}
                        className={`border-b transition-colors hover:bg-white/5 ${i % 2 === 0 ? "bg-white/[0.02]" : ""}`}
                      >
                        <td className="py-3 pr-4">
                          <p className="font-medium text-foreground">{label}</p>
                          <p className="text-xs text-muted-foreground">{description}</p>
                        </td>
                        {MODALITIES.map((mod) => {
                          const s = data.byModality[mod][key];
                          return (
                            <td key={mod} className="text-center py-3 px-3 tabular-nums">
                              {s.n === 0 ? (
                                <span className="text-muted-foreground text-xs">no data</span>
                              ) : (
                                <>
                                  <span className="font-semibold">{fmt(s.mean)}</span>
                                  <span className="text-muted-foreground"> ({fmt(s.sd)})</span>
                                </>
                              )}
                            </td>
                          );
                        })}
                        <td className="text-center py-3 px-3 tabular-nums">
                          {(() => {
                            const s = data.overall[key];
                            return s.n === 0 ? (
                              <span className="text-muted-foreground text-xs">no data</span>
                            ) : (
                              <>
                                <span className="font-semibold">{fmt(s.mean)}</span>
                                <span className="text-muted-foreground"> ({fmt(s.sd)})</span>
                              </>
                            );
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground mt-4 italic">
                Note: Values are Mean (SD). Composites are the mean of their constituent Likert items.
                Missing cells indicate zero responses for that modality.
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Scoring key ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="">
            <CardHeader>
              <CardTitle className="text-base">Composite Scoring Key</CardTitle>
              <CardDescription>How each score maps to the MSA framework constructs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                {[
                  { label: "Empathy & Social Presence", items: "Q3 + Q4", role: "Mediator — affective bandwidth pathway" },
                  { label: "Anticipated Stigma Reduction", items: "Q5 + Q6", role: "Primary outcome — H1 & main claim (SSOSH-inspired)" },
                  { label: "Help-Seeking Intention", items: "Q7 + Q8", role: "Primary outcome — ultimate behavioural target" },
                  { label: "Usability & Naturalness", items: "Q2 + Q9", role: "Feasibility metric — UI/UX acceptability" },
                ].map((row) => (
                  <div key={row.label} className="p-3 rounded-lg bg-white/5 border space-y-1">
                    <p className="font-semibold text-foreground">{row.label}</p>
                    <p className="text-xs text-mindora-primary font-medium">{row.items}</p>
                    <p className="text-xs text-muted-foreground">{row.role}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Export footer nudge ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center pb-6"
        >
          <p className="text-xs text-muted-foreground mb-3">
            CSV includes raw Q2–Q9 ratings + computed composites, ready for Excel / R / SPSS.
          </p>
          <Button
            onClick={handleExport}
            disabled={exporting}
            variant="outline"
            className="gap-2 border-mindora-primary/40 hover:border-mindora-primary text-mindora-primary hover:bg-mindora-primary/10"
          >
            {exporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download mindora_pilot_feedback.csv
          </Button>
        </motion.div>

      </div>
    </div>
  );
}
