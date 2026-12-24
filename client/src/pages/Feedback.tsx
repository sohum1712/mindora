import { API_BASE_URL } from '@/config';
import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Send,
  Loader2,
  ArrowLeft,
  MessageSquareText,
  Mic,
  Bot,
  Sparkles,
  BarChart3,
  ShieldCheck,
  Zap,
  Clock,
  HeartHandshake,
  Smile,
  Frown,
  Meh,
  ThumbsUp,
  Star,
  ChevronRight,
  Sparkle,
  Lock,
  Heart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import Navigation from "@/components/Navigation";

// ─── Types ────────────────────────────────────────────────────────────────────

type Modality = "Text-only" | "Voice-only" | "Voice with Avatar";

interface Ratings {
  q2: number; q3: number; q4: number; q5: number;
  q6: number; q7: number; q8: number; q9: number;
}

interface QuestionDef {
  key: keyof Ratings;
  label: string;
  group: "Usability" | "Empathy" | "Stigma" | "Intent";
  description: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MODALITIES: { type: Modality; title: string; desc: string; icon: React.ElementType; badge: string }[] = [
  {
    type: "Text-only",
    title: "Text Chat",
    desc: "Typed text interaction with instant AI responses",
    icon: MessageSquareText,
    badge: "Text"
  },
  {
    type: "Voice-only",
    title: "Voice Speech",
    desc: "Real-time speech & dynamic voice conversation",
    icon: Mic,
    badge: "Voice"
  },
  {
    type: "Voice with Avatar",
    title: "AI Avatar",
    desc: "Interactive 3D visual avatar with realistic voice & expressions",
    icon: Bot,
    badge: "Avatar"
  }
];

const LIKERT_QUESTIONS: QuestionDef[] = [
  { key: "q2", label: "The conversation felt natural, fluid, and responsive.", group: "Usability", description: "Latency, natural dialogue, and conversation flow" },
  { key: "q9", label: "Overall, using Mindora was effortless and intuitive.", group: "Usability", description: "User interface and overall interaction ease" },

  { key: "q3", label: "The AI agent felt empathetic, warm, and understanding.", group: "Empathy", description: "Emotional tone, active listening, and resonance" },
  { key: "q4", label: "I felt the AI companion was genuinely present during the session.", group: "Empathy", description: "Attentiveness and social presence" },

  { key: "q5", label: "I felt comfortable and free from judgment while sharing.", group: "Stigma", description: "Safe, confidential, and supportive environment" },
  { key: "q6", label: "This system made it easier to express sensitive thoughts.", group: "Stigma", description: "Lowering emotional barriers to open up" },

  { key: "q7", label: "I would use Mindora again if I faced mental health challenges.", group: "Intent", description: "Likelihood of future adoption" },
  { key: "q8", label: "Mindora makes seeking mental health support feel approachable.", group: "Intent", description: "Accessibility and approachability of support" },
];

const GROUP_CONFIG: Record<
  string,
  { name: string; icon: React.ElementType; color: string; bg: string }
> = {
  Usability: {
    name: "Usability & Flow",
    icon: Zap,
    color: "text-[#121214] dark:text-violet-400",
    bg: "bg-[#121214]/10 dark:bg-violet-950/40"
  },
  Empathy: {
    name: "Empathy & Presence",
    icon: Heart,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-500/10 dark:bg-purple-950/40"
  },
  Stigma: {
    name: "Safety & Stigma Reduction",
    icon: ShieldCheck,
    color: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-500/10 dark:bg-teal-950/40"
  },
  Intent: {
    name: "Help-Seeking Intent",
    icon: Star,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10 dark:bg-amber-950/40"
  },
};

const RATING_STEPS = [
  { value: 1, label: "Strongly Disagree", emoji: "😡", color: "hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40", activeBg: "bg-red-500 text-white" },
  { value: 2, label: "Disagree", emoji: "🙁", color: "hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-950/40", activeBg: "bg-orange-500 text-white" },
  { value: 3, label: "Neutral", emoji: "😐", color: "hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40", activeBg: "bg-amber-500 text-white" },
  { value: 4, label: "Agree", emoji: "🙂", color: "hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-950/40", activeBg: "bg-violet-600 text-white" },
  { value: 5, label: "Strongly Agree", emoji: "🌟", color: "hover:bg-[#121214]/10 hover:text-[#121214] dark:hover:bg-violet-950/40", activeBg: "bg-[#121214] text-white" },
];

const QUICK_TAGS = [
  "✨ Deeply empathetic",
  "⚡ Instant response speed",
  "🎙️ Crisp voice audio",
  "🤖 Realistic 3D avatar",
  "🔒 Non-judgmental & safe",
  "💡 Practical coping tips",
  "🌿 Calming & reassuring"
];

const EMPTY_RATINGS: Ratings = { q2: 0, q3: 0, q4: 0, q5: 0, q6: 0, q7: 0, q8: 0, q9: 0 };

// ─── Sub-components ───────────────────────────────────────────────────────────

function RatingRow({
  index,
  question,
  value,
  onChange,
}: {
  index: number;
  question: QuestionDef;
  value: number;
  onChange: (v: number) => void;
}) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;
  const currentStep = RATING_STEPS.find((s) => s.value === active);

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card/40 dark:bg-card/20 backdrop-blur-md border border-border/40 hover:border-[#121214]/30 transition-all duration-300 shadow-sm hover:shadow-[6px_6px_0_#C6F135] hover:-translate-y-0.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#121214]/10 text-[#121214] dark:text-violet-300 font-bold text-xs flex items-center justify-center border border-[#121214]/20 mt-0.5">
            {index + 1}
          </span>
          <div>
            <h4 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
              {question.label}
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">{question.description}</p>
          </div>
        </div>

        {/* Selected badge */}
        {value > 0 ? (
          <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
            <CheckCircle2 className="w-3.5 h-3.5 text-violet-600" />
            {RATING_STEPS[value - 1].label}
          </span>
        ) : (
          <span className="self-start sm:self-center text-[11px] font-medium text-muted-foreground bg-muted/50 px-2.5 py-0.5 rounded-full">
            Tap to rate
          </span>
        )}
      </div>

      {/* Expressive Emoji Scale Bar */}
      <div className="space-y-2">
        <div
          className="grid grid-cols-5 gap-2"
          onMouseLeave={() => setHovered(0)}
          role="radiogroup"
          aria-label={question.label}
        >
          {RATING_STEPS.map((step) => {
            const isSelected = value === step.value;
            const isHovered = hovered === step.value;

            return (
              <button
                key={step.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onMouseEnter={() => setHovered(step.value)}
                onClick={() => onChange(step.value)}
                className={`
                  relative flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-xs font-bold transition-all duration-200
                  ${
                    isSelected
                      ? `${step.activeBg} border-transparent shadow-lg scale-105`
                      : isHovered
                      ? `${step.color} border-[#121214]/40 bg-background scale-[1.02]`
                      : "bg-background/80 text-muted-foreground hover:text-foreground"
                  }
                `}
              >
                <span className={`text-lg sm:text-xl transition-transform duration-200 ${isSelected || isHovered ? "scale-125" : "opacity-80"}`}>
                  {step.emoji}
                </span>
                <span className="mt-1 text-[11px] font-bold tabular-nums">{step.value}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Scale Description */}
        <div className="h-4 flex items-center justify-between text-[11px] text-muted-foreground px-1">
          <span>1 = Strongly Disagree</span>
          <AnimatePresence mode="wait">
            {currentStep && (
              <motion.span
                key={currentStep.value}
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 2 }}
                transition={{ duration: 0.15 }}
                className="font-bold text-[#121214] dark:text-violet-400 flex items-center gap-1"
              >
                {currentStep.emoji} {currentStep.label}
              </motion.span>
            )}
          </AnimatePresence>
          <span>5 = Strongly Agree</span>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Feedback() {
  const navigate = useNavigate();
  const location = useLocation();

  // Pre-fill modality if coming from Session.tsx
  const stateModality = (location.state as { modality?: Modality; fromSession?: boolean } | null)
    ?.modality ?? null;

  const [modality, setModality] = useState<Modality | null>(stateModality);
  const [ratings, setRatings] = useState<Ratings>(EMPTY_RATINGS);
  const [comments, setComments] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const setRating = (key: keyof Ratings, value: number) =>
    setRatings((prev) => ({ ...prev, [key]: value }));

  const answeredCount = (modality ? 1 : 0) + Object.values(ratings).filter((v) => v > 0).length;
  const totalQuestions = 9;
  const progressPct = Math.round((answeredCount / totalQuestions) * 100);
  const allRatingsSet = Object.values(ratings).every((v) => v > 0);

  const toggleTag = (tag: string) => {
    if (comments.includes(tag)) {
      setComments((prev) => prev.replace(tag, "").replace(/\s+/g, " ").trim());
    } else {
      setComments((prev) => (prev ? `${prev} ${tag}` : tag).trim());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!modality) {
      toast.error("Please select the modality you experienced.");
      return;
    }
    if (!allRatingsSet) {
      toast.error("Please rate all statements before submitting.");
      return;
    }

    setLoading(true);
    try {
      const apiBase = API_BASE_URL;
      const res = await fetch(`${apiBase}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modality, ratings, comments: comments.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message ?? "Submission failed.");
      }

      setSubmitted(true);
      toast.success("Thank you! Your feedback has been recorded.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Thank-you Screen ──────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#EBE8FF] flex flex-col justify-between pt-24 pb-16 px-4">
        <Navigation />

        <div className="max-w-lg mx-auto w-full text-center space-y-8 my-auto">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="relative inline-flex items-center justify-center"
          >
            <div className="absolute inset-0 bg-[#121214]/20 rounded-full blur-3xl scale-150 animate-pulse" />
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#121214] to-violet-600 text-white flex items-center justify-center shadow-2xl shadow-[#121214]/40 border-4 border-white dark:border-card">
              <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-3"
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" />
              Evaluation Saved
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              Thank You for Your Feedback!
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto leading-relaxed">
              Your empirical ratings directly contribute to research on AI conversational modalities for mental healthcare.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card/60 backdrop-blur-xl border border-border/80 rounded-2xl p-6 shadow-xl text-left space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Submitted Summary
              </span>
              <span className="text-xs font-bold text-[#121214] dark:text-violet-400 bg-[#121214]/10 px-3 py-1 rounded-full border border-[#121214]/20">
                {modality}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-background/80 rounded-xl p-3 border border-border/40">
                <span className="text-muted-foreground block mb-0.5">Completed Ratings</span>
                <span className="text-base font-bold text-foreground">8 / 8 Statements</span>
              </div>
              <div className="bg-background/80 rounded-xl p-3 border border-border/40">
                <span className="text-muted-foreground block mb-0.5">Comments</span>
                <span className="text-base font-bold text-foreground truncate">
                  {comments ? `${comments.slice(0, 24)}...` : "None"}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <Button
              onClick={() => navigate("/feedback/analytics")}
              variant="outline"
              className="py-6 border-border hover:bg-[#121214]/10 hover:text-[#121214] dark:hover:text-violet-400 font-semibold rounded-xl text-sm transition-all"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              View Analytics Summary
            </Button>
            <Button
              onClick={() => navigate("/dashboard")}
              className="py-6 bg-[#121214] hover:bg-[#0B0B0D] text-white font-semibold rounded-xl text-sm shadow-lg shadow-[#121214]/25 transition-all"
            >
              Back to Dashboard
              <ChevronRight className="w-4 h-4 ml-1.5" />
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  // ── Form Survey Screen ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-b from-mindora-surface via-background to-background text-foreground relative">
      {/* Include Official Mindora Floating Dark-Green Navigation Bar */}
      <Navigation />

      {/* Hero Header Banner */}
      <div className="pt-28 pb-6 px-4 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-[#121214] text-white shadow-md shadow-[#121214]/20"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-300" />
            Mindora User Experience Evaluation
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground"
          >
            How Was Your Session with <span className="text-[#121214] dark:text-violet-400">Mindora?</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-lg mx-auto"
          >
            Your responses are completely anonymous and directly improve real-time empathetic AI care for everyone.
          </motion.p>

          {/* Quick Info Badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-[#121214] dark:text-violet-400" />
              Takes ~2 mins
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border text-muted-foreground">
              <Lock className="w-3.5 h-3.5 text-[#121214] dark:text-violet-400" />
              100% Anonymous
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 font-medium">
              <Sparkle className="w-3.5 h-3.5 text-violet-600" />
              {answeredCount} of {totalQuestions} answered ({progressPct}%)
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-40">
        <form onSubmit={handleSubmit} className="space-y-10">

          {/* ── SECTION 1: Modality Selection ── */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#121214] text-white text-xs font-bold flex items-center justify-center">1</span>
                  Select the modality you experienced
                </h2>
                <p className="text-xs text-muted-foreground ml-8">Which interaction style did you use in this session?</p>
              </div>
              {stateModality && (
                <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                  Pre-filled
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {MODALITIES.map((item) => {
                const Icon = item.icon;
                const isSelected = modality === item.type;

                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setModality(item.type)}
                    className={`
                      relative p-5 rounded-2xl border text-left transition-all duration-300 flex flex-col justify-between
                      ${
                        isSelected
                          ? "bg-gradient-to-br from-[#121214]/10 via-[#121214]/5 to-transparent border-[#121214] shadow-lg shadow-[#121214]/10 scale-[1.02]"
                          : "bg-card/50 hover:bg-card border-border/60 hover:border-[#121214]/40"
                      }
                    `}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-xl ${isSelected ? "bg-[#121214] text-white" : "bg-muted text-muted-foreground"}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      {isSelected ? (
                        <CheckCircle2 className="w-5 h-5 text-[#121214] dark:text-violet-400" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-muted-foreground/30" />
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        {item.badge}
                      </span>
                      <h3 className="text-base font-bold text-foreground mb-1">{item.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── SECTION 2: Categorized Likert Questions ── */}
          <section className="space-y-8">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#121214] text-white text-xs font-bold flex items-center justify-center">2</span>
                Rate your interaction statements
              </h2>
              <p className="text-xs text-muted-foreground ml-8">Tap an emoji score from 1 (Strongly Disagree) to 5 (Strongly Agree)</p>
            </div>

            {/* Render Category Groups */}
            {(["Usability", "Empathy", "Stigma", "Intent"] as const).map((groupKey) => {
              const groupCfg = GROUP_CONFIG[groupKey];
              const GroupIcon = groupCfg.icon;
              const questions = LIKERT_QUESTIONS.filter((q) => q.group === groupKey);

              return (
                <div key={groupKey} className="space-y-4">
                  {/* Category Header */}
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-xl ${groupCfg.bg} ${groupCfg.color}`}>
                      <GroupIcon className="w-4 h-4" />
                    </div>
                    <h3 className={`text-xs font-bold uppercase tracking-wider ${groupCfg.color}`}>
                      {groupCfg.name}
                    </h3>
                    <div className="h-px flex-1 bg-border/40" />
                  </div>

                  {/* Question Rows */}
                  <div className="space-y-3">
                    {questions.map((q) => {
                      const globalIndex = LIKERT_QUESTIONS.findIndex((item) => item.key === q.key);
                      return (
                        <RatingRow
                          key={q.key}
                          index={globalIndex}
                          question={q}
                          value={ratings[q.key]}
                          onChange={(val) => setRating(q.key, val)}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          {/* ── SECTION 3: Additional Qualitative Feedback ── */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#121214] text-white text-xs font-bold flex items-center justify-center">3</span>
                Additional comments <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
              </h2>
              <p className="text-xs text-muted-foreground ml-8">Anything specific that stood out during your interaction?</p>
            </div>

            {/* Quick Tag Pills */}
            <div className="flex flex-wrap gap-2 pl-8">
              {QUICK_TAGS.map((tag) => {
                const active = comments.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`
                      text-xs px-3.5 py-1.5 rounded-full border transition-all duration-150 font-medium
                      ${
                        active
                          ? "bg-[#121214] text-white border-[#121214] shadow-sm"
                          : "bg-card hover:bg-muted border-border/60 text-muted-foreground hover:text-foreground"
                      }
                    `}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="pl-8 space-y-1.5">
              <Textarea
                placeholder="Share your thoughts about your conversation..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={4}
                maxLength={2000}
                className="resize-none bg-card/50 border-border/70 focus:border-[#121214] focus:ring-[#121214] rounded-2xl p-4 text-sm"
              />
              <div className="flex justify-between items-center text-xs text-muted-foreground">
                <span>Your privacy is protected</span>
                <span>{comments.length} / 2000</span>
              </div>
            </div>
          </section>

          {/* ── SUBMIT BAR ── */}
          <div className="pt-4">
            {!allRatingsSet || !modality ? (
              <p className="text-xs text-center text-amber-600 dark:text-amber-400 font-medium mb-3">
                {!modality
                  ? "Please select your modality in Step 1."
                  : `Please rate all statements (${totalQuestions - answeredCount} remaining).`}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={loading || !modality || !allRatingsSet}
              className="w-full bg-[#121214] hover:bg-[#0B0B0D] disabled:opacity-40 text-white py-6 text-base font-bold rounded-2xl transition-all duration-300 shadow-xl shadow-[#121214]/25 hover:shadow-[6px_6px_0_#C6F135] hover:-translate-y-0.5 hover:scale-[1.005]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Recording Feedback...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Send className="w-5 h-5" />
                  Submit Evaluation
                </span>
              )}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}


