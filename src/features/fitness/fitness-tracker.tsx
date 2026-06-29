"use client";

import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Dumbbell,
  Gift,
  Pencil,
  RotateCcw,
  Save,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp
} from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "personal-fitness-habit-records";

const workoutOptions = [
  "Chest",
  "Biceps",
  "Triceps",
  "Legs",
  "Shoulders",
  "Back",
  "Abs",
  "Cardio",
  "Rest"
] as const;

type Workout = (typeof workoutOptions)[number];

type FitnessRecord = {
  id: string;
  date: string;
  weight: number;
  workout: Workout[];
  smoked: boolean;
  cigarettes: number;
  reward: boolean;
  notes: string;
  createdAt: string;
};

type FormState = {
  date: string;
  weight: string;
  workout: Workout[];
  smoked: "yes" | "no";
  cigarettes: string;
  reward: "yes" | "no";
  notes: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

const panelClass =
  "rounded-[1.25rem] border border-white/10 bg-[#16181D]/78 shadow-[0_24px_80px_rgba(0,0,0,0.42)] backdrop-blur-xl transition duration-300 hover:border-cyan-300/35 hover:shadow-[0_26px_90px_rgba(0,229,255,0.1)]";

const inputClass =
  "h-12 rounded-2xl border-white/10 bg-[#0F1117]/90 px-4 text-sm font-semibold text-white shadow-inner outline-none transition placeholder:text-[#6F7480] focus:border-cyan-300/70 focus:ring-4 focus:ring-cyan-300/10";

const textAreaClass =
  "min-h-28 rounded-2xl border-white/10 bg-[#0F1117]/90 px-4 py-3 text-sm font-semibold text-white shadow-inner outline-none transition placeholder:text-[#6F7480] focus:border-cyan-300/70 focus:ring-4 focus:ring-cyan-300/10";

const primaryButtonClass =
  "h-11 rounded-full border-cyan-300/40 bg-cyan-300 px-5 text-sm font-black text-[#05070A] shadow-[0_0_28px_rgba(0,229,255,0.26)] transition duration-300 hover:scale-[1.02] hover:border-cyan-200 hover:bg-white hover:shadow-[0_0_44px_rgba(0,229,255,0.42)] focus:ring-cyan-300/30";

const secondaryButtonClass =
  "h-11 rounded-full border-white/10 bg-white/[0.06] px-5 text-sm font-bold text-white shadow-none transition duration-300 hover:scale-[1.02] hover:border-purple-300/45 hover:bg-purple-400/10 hover:text-white hover:shadow-[0_0_32px_rgba(124,77,255,0.2)] focus:ring-purple-300/25";

const dangerButtonClass =
  "rounded-full border-rose-300/20 bg-rose-500/10 text-rose-100 shadow-none transition duration-300 hover:scale-[1.02] hover:border-rose-300/50 hover:bg-rose-500/20 hover:text-white focus:ring-rose-300/25";

function toDateInputValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function getTodayDateValue() {
  return toDateInputValue(new Date());
}

function createEmptyForm(): FormState {
  return {
    date: getTodayDateValue(),
    weight: "",
    workout: [],
    smoked: "no",
    cigarettes: "",
    reward: "no",
    notes: ""
  };
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseDateValue(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDisplayDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(parseDateValue(value));
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric"
  }).format(parseDateValue(value));
}

function getWeekBounds(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 7);

  return { start, end };
}

function isSameWeek(dateValue: string, bounds: { start: Date; end: Date }) {
  const date = parseDateValue(dateValue);
  return date >= bounds.start && date < bounds.end;
}

function sortRecords(records: FitnessRecord[]) {
  return [...records].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function normalizeWorkouts(value: unknown): Workout[] {
  if (typeof value === "string" && workoutOptions.includes(value as Workout)) {
    return [value as Workout];
  }

  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is Workout => typeof item === "string" && workoutOptions.includes(item as Workout));
}

function normalizeFitnessRecord(value: unknown): FitnessRecord | null {
  if (!value || typeof value !== "object") return null;

  const record = value as FitnessRecord;
  const workouts = normalizeWorkouts(record.workout);

  if (
    typeof record.id === "string" &&
    typeof record.date === "string" &&
    typeof record.weight === "number" &&
    workouts.length > 0 &&
    typeof record.cigarettes === "number" &&
    typeof record.reward === "boolean" &&
    typeof record.notes === "string" &&
    typeof record.createdAt === "string"
  ) {
    return {
      ...record,
      workout: workouts,
      smoked: typeof record.smoked === "boolean" ? record.smoked : record.cigarettes > 0
    };
  }

  return null;
}

function validateForm(form: FormState): FormErrors {
  const errors: FormErrors = {};
  const weight = Number(form.weight);
  const cigarettes = Number(form.cigarettes);

  if (!form.date) {
    errors.date = "Date is required.";
  }

  if (form.workout.length === 0) {
    errors.workout = "Select at least one workout option.";
  }

  if (form.weight.trim() === "" || !Number.isFinite(weight)) {
    errors.weight = "Weight must be a number.";
  } else if (weight < 0) {
    errors.weight = "Weight cannot be negative.";
  }

  if (form.smoked === "yes") {
    if (form.cigarettes.trim() === "" || !Number.isFinite(cigarettes)) {
      errors.cigarettes = "Cigarettes must be a number.";
    } else if (cigarettes < 0) {
      errors.cigarettes = "Cigarettes cannot be negative.";
    } else if (!Number.isInteger(cigarettes)) {
      errors.cigarettes = "Cigarettes must be a whole number.";
    }
  }

  return errors;
}

function formatWorkoutList(workouts: Workout[]) {
  return workouts.join(", ");
}

function formatLastWorkout(workouts?: Workout[]) {
  if (!workouts || workouts.length === 0) return "No workout yet";

  const activeWorkouts = workouts.filter((workout) => workout !== "Rest");
  return activeWorkouts.length > 0 ? formatWorkoutList(activeWorkouts) : "Rest";
}

function FieldTitle({ label }: { label: string }) {
  return <label className="text-xs font-black uppercase tracking-[0.18em] text-[#A0A0A0]">{label}</label>;
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm font-bold text-rose-300">{message}</p>;
}

function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  index
}: {
  label: string;
  value: string;
  helper?: string;
  icon: typeof Scale;
  index: number;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.045, duration: 0.42, ease: "easeOut" }}
      whileHover={{ y: -4, scale: 1.01 }}
      className={cn(panelClass, "group relative min-h-40 overflow-hidden p-5")}
    >
      <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full bg-cyan-300/10 blur-3xl transition duration-500 group-hover:bg-cyan-300/20" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-32 w-32 rounded-full bg-purple-500/10 blur-3xl transition duration-500 group-hover:bg-purple-500/20" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#A0A0A0]">{label}</p>
          <p className="mt-4 text-3xl font-black tracking-tight text-white">{value}</p>
        </div>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200 shadow-[0_0_34px_rgba(0,229,255,0.16)] transition duration-300 group-hover:border-cyan-300/50 group-hover:text-white">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      {helper ? <p className="relative mt-4 text-sm font-semibold leading-6 text-[#A0A0A0]">{helper}</p> : null}
    </motion.article>
  );
}

function WeightTrendChart({ records }: { records: FitnessRecord[] }) {
  const chartRecords = useMemo(() => sortRecords(records).reverse().slice(-8), [records]);
  const width = 560;
  const height = 220;
  const paddingX = 34;
  const paddingY = 28;
  const weights = chartRecords.map((record) => record.weight);
  const minWeight = weights.length > 0 ? Math.min(...weights) : 0;
  const maxWeight = weights.length > 0 ? Math.max(...weights) : 0;
  const weightRange = Math.max(maxWeight - minWeight, 1);
  const points = chartRecords.map((record, index) => {
    const x =
      chartRecords.length === 1
        ? width / 2
        : paddingX + (index / (chartRecords.length - 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((record.weight - minWeight) / weightRange) * (height - paddingY * 2);
    return { x, y, record };
  });
  const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.18, duration: 0.45, ease: "easeOut" }}
      className={cn(panelClass, "overflow-hidden p-5")}
      aria-labelledby="trend-heading"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-200/80">Weight trend</p>
          <h2 id="trend-heading" className="mt-2 text-xl font-black tracking-tight text-white">
            Recent Progress
          </h2>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#A0A0A0]">
          <TrendingUp className="h-4 w-4 text-cyan-200" aria-hidden />
          {chartRecords.length} points
        </span>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B0F]/70 p-3 shadow-inner">
        {points.length === 0 ? (
          <div className="relative grid min-h-56 place-items-center overflow-hidden text-center">
            <svg
              className="absolute inset-0 h-full w-full opacity-70"
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label="Weight trend chart"
            >
              {[0, 1, 2, 3].map((line) => {
                const y = paddingY + line * ((height - paddingY * 2) / 3);
                return (
                  <line key={line} x1={paddingX} x2={width - paddingX} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
                );
              })}
              <path
                d={`M ${paddingX} ${height - paddingY} C ${width * 0.32} ${height * 0.54}, ${width * 0.58} ${
                  height * 0.74
                }, ${width - paddingX} ${height * 0.4}`}
                fill="none"
                stroke="rgba(0,229,255,0.18)"
                strokeLinecap="round"
                strokeWidth="4"
              />
            </svg>
            <div className="relative rounded-2xl border border-white/10 bg-[#0B0B0F]/80 px-6 py-5 shadow-[0_18px_70px_rgba(0,0,0,0.35)] backdrop-blur-md">
              <BarChart3 className="mx-auto h-9 w-9 text-cyan-200/70" aria-hidden />
              <p className="mt-3 font-black text-white">No chart data yet</p>
              <p className="mt-2 text-sm font-semibold text-[#A0A0A0]">Save a log to draw your first trend line.</p>
            </div>
          </div>
        ) : (
          <svg className="h-56 w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Weight trend chart">
            <defs>
              <linearGradient id="weight-line-gradient" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#00E5FF" />
                <stop offset="100%" stopColor="#7C4DFF" />
              </linearGradient>
              <filter id="weight-line-glow">
                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {[0, 1, 2, 3].map((line) => {
              const y = paddingY + line * ((height - paddingY * 2) / 3);
              return <line key={line} x1={paddingX} x2={width - paddingX} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />;
            })}

            {points.length === 1 ? null : (
              <motion.polyline
                fill="none"
                stroke="url(#weight-line-gradient)"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="4"
                filter="url(#weight-line-glow)"
                points={polyline}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            )}

            {points.map((point, index) => (
              <g key={point.record.id}>
                <motion.circle
                  cx={point.x}
                  cy={point.y}
                  r="5"
                  fill={index === points.length - 1 ? "#00E5FF" : "#7C4DFF"}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.25 + index * 0.05, duration: 0.25 }}
                />
                {index === 0 || index === points.length - 1 ? (
                  <text x={point.x} y={height - 8} textAnchor="middle" fill="#A0A0A0" fontSize="12" fontWeight="700">
                    {formatShortDate(point.record.date)}
                  </text>
                ) : null}
              </g>
            ))}
          </svg>
        )}
      </div>
    </motion.section>
  );
}

export function FitnessTracker() {
  const [records, setRecords] = useState<FitnessRecord[]>([]);
  const [form, setForm] = useState<FormState>(() => createEmptyForm());
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState("");
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRecords(sortRecords(parsed.map(normalizeFitnessRecord).filter((record): record is FitnessRecord => Boolean(record))));
        }
      } catch {
        setRecords([]);
      }
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [loaded, records]);

  const sortedRecords = useMemo(() => sortRecords(records), [records]);

  const stats = useMemo(() => {
    const latestRecord = sortedRecords[0];
    const weekBounds = getWeekBounds(new Date());
    const currentWeekRecords = sortedRecords.filter((record) => isSameWeek(record.date, weekBounds));
    const workoutDaysThisWeek = currentWeekRecords.filter((record) => record.workout.some((workout) => workout !== "Rest")).length;
    const cigarettesThisWeek = currentWeekRecords.reduce((total, record) => total + record.cigarettes, 0);
    const rewardsThisWeek = currentWeekRecords.filter((record) => record.reward).length;
    const lastWorkout = sortedRecords.find((record) => record.workout.some((workout) => workout !== "Rest"));
    const averageWeight =
      sortedRecords.length > 0
        ? sortedRecords.reduce((total, record) => total + record.weight, 0) / sortedRecords.length
        : null;

    return {
      latestWeight: latestRecord ? `${latestRecord.weight.toFixed(1)} kg` : "No data",
      latestWeightDate: latestRecord ? formatDisplayDate(latestRecord.date) : "Add your first daily log",
      workoutDaysThisWeek,
      cigarettesThisWeek,
      rewardsThisWeek,
      lastWorkout: formatLastWorkout(lastWorkout?.workout),
      averageWeight: averageWeight === null ? "No data" : `${averageWeight.toFixed(1)} kg`,
      recordCount: sortedRecords.length
    };
  }, [sortedRecords]);

  function updateFormField(field: Exclude<keyof FormState, "workout">, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function toggleWorkout(workout: Workout) {
    setForm((current) => {
      if (workout === "Rest") {
        return {
          ...current,
          workout: current.workout.includes("Rest") ? [] : ["Rest"]
        };
      }

      const withoutRest = current.workout.filter((item) => item !== "Rest");
      const nextWorkout = withoutRest.includes(workout)
        ? withoutRest.filter((item) => item !== workout)
        : [...withoutRest, workout];

      return {
        ...current,
        workout: nextWorkout
      };
    });
    setErrors((current) => ({ ...current, workout: undefined }));
  }

  function handleSmokedChange(value: "yes" | "no") {
    setForm((current) => ({
      ...current,
      smoked: value,
      cigarettes: value === "yes" ? current.cigarettes : ""
    }));
    setErrors((current) => ({ ...current, smoked: undefined, cigarettes: undefined }));
  }

  function resetForm() {
    setForm(createEmptyForm());
    setEditingDate(null);
    setErrors({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setMessage("");
      return;
    }

    const existing = records.find((record) => record.date === form.date);
    const nextRecord: FitnessRecord = {
      id: existing?.id ?? createId(),
      date: form.date,
      weight: Number(form.weight),
      workout: form.workout,
      smoked: form.smoked === "yes",
      cigarettes: form.smoked === "yes" ? Number(form.cigarettes) : 0,
      reward: form.reward === "yes",
      notes: form.notes.trim(),
      createdAt: existing?.createdAt ?? new Date().toISOString()
    };

    setRecords((current) => sortRecords([nextRecord, ...current.filter((record) => record.date !== form.date)]));
    setMessage(`${existing ? "Updated" : "Saved"} ${formatDisplayDate(form.date)}.`);
    resetForm();
  }

  function handleEdit(record: FitnessRecord) {
    setForm({
      date: record.date,
      weight: String(record.weight),
      workout: record.workout,
      smoked: record.smoked || record.cigarettes > 0 ? "yes" : "no",
      cigarettes: record.smoked || record.cigarettes > 0 ? String(record.cigarettes) : "",
      reward: record.reward ? "yes" : "no",
      notes: record.notes
    });
    setEditingDate(record.date);
    setErrors({});
    setMessage(`Editing ${formatDisplayDate(record.date)}.`);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleDelete(record: FitnessRecord) {
    setRecords((current) => current.filter((item) => item.id !== record.id));

    if (editingDate === record.date) {
      resetForm();
    }

    setMessage(`Deleted ${formatDisplayDate(record.date)}.`);
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#0B0B0F] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute left-[-12rem] top-[-10rem] h-[28rem] w-[28rem] rounded-full bg-cyan-300/10 blur-[120px]" />
        <div className="absolute right-[-14rem] top-24 h-[30rem] w-[30rem] rounded-full bg-purple-500/12 blur-[130px]" />
        <div className="absolute bottom-[-12rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-cyan-300/6 blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:44px_44px]" />
      </div>

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8"
      >
        <header className="flex flex-col gap-6 py-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: "easeOut" }}
              className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs font-black uppercase tracking-[0.18em] text-cyan-100 shadow-[0_0_36px_rgba(0,229,255,0.08)]"
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              Personal command center
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06, duration: 0.45, ease: "easeOut" }}
              className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Fitness and Habit Log
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.45, ease: "easeOut" }}
              className="mt-4 max-w-2xl text-base font-semibold leading-7 text-[#A0A0A0]"
            >
              A focused cockpit for daily weight, training, cigarettes, rewards, and notes.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.45, ease: "easeOut" }}
            className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
          >
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-xl">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#A0A0A0]">Records</p>
              <p className="mt-1 text-2xl font-black text-white">{stats.recordCount}</p>
            </div>
            <div className="rounded-2xl border border-purple-300/20 bg-purple-400/10 px-4 py-3 backdrop-blur-xl">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#A0A0A0]">Status</p>
              <p className="mt-1 text-sm font-black text-purple-100">Local only</p>
            </div>
          </motion.div>
        </header>

        <section aria-labelledby="dashboard-heading" className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-200/80">Overview</p>
              <h2 id="dashboard-heading" className="mt-2 text-2xl font-black tracking-tight text-white">
                Dashboard
              </h2>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Latest weight"
              value={stats.latestWeight}
              helper={stats.latestWeightDate}
              icon={Scale}
              index={0}
            />
            <StatCard
              label="Workout days"
              value={String(stats.workoutDaysThisWeek)}
              helper="Current week, excluding rest"
              icon={Dumbbell}
              index={1}
            />
            <StatCard
              label="Cigarettes"
              value={String(stats.cigarettesThisWeek)}
              helper="Current week total"
              icon={Activity}
              index={2}
            />
            <StatCard
              label="Reward times"
              value={String(stats.rewardsThisWeek)}
              helper="Current week total"
              icon={Gift}
              index={3}
            />
            <StatCard
              label="Last workout"
              value={stats.lastWorkout}
              helper="Most recent non-rest entry"
              icon={ClipboardList}
              index={4}
            />
            <StatCard
              label="Average weight"
              value={stats.averageWeight}
              helper="Across all saved records"
              icon={CalendarDays}
              index={5}
            />
          </div>
        </section>

        <WeightTrendChart records={sortedRecords} />

        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div
            ref={formRef}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.45, ease: "easeOut" }}
            className={cn(panelClass, "p-5 sm:p-6")}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-purple-200/80">Daily input</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-white">Daily Log</h2>
                <p className="mt-2 text-sm font-semibold text-[#A0A0A0]">
                  {editingDate ? `Editing ${formatDisplayDate(editingDate)}` : "Add or update a day"}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={resetForm}
                title="Reset form"
                aria-label="Reset form"
                className="rounded-2xl border-white/10 bg-white/[0.06] text-[#A0A0A0] hover:scale-105 hover:bg-white/10 hover:text-white focus:ring-cyan-300/25"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
              </Button>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <FieldTitle label="Date" />
                  <Input
                    aria-label="Date"
                    className={inputClass}
                    type="date"
                    value={form.date}
                    onChange={(event) => updateFormField("date", event.target.value)}
                  />
                  <ErrorText message={errors.date} />
                </div>

                <div className="space-y-2">
                  <FieldTitle label="Weight in kg" />
                  <Input
                    aria-label="Weight in kg"
                    className={inputClass}
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    type="number"
                    value={form.weight}
                    placeholder="82.5"
                    onChange={(event) => updateFormField("weight", event.target.value)}
                  />
                  <ErrorText message={errors.weight} />
                </div>
              </div>

              <div className="space-y-2">
                <FieldTitle label="Workout body parts" />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Workout body parts">
                  {workoutOptions.map((workout) => {
                    const selected = form.workout.includes(workout);

                    return (
                      <button
                        key={workout}
                        type="button"
                        aria-pressed={selected}
                        className={cn(
                          "min-h-11 rounded-2xl border px-3 text-sm font-black transition duration-300 hover:scale-[1.02] focus:outline-none focus:ring-4",
                          selected
                            ? "border-cyan-300/70 bg-cyan-300/12 text-white shadow-[0_0_28px_rgba(0,229,255,0.18)] focus:ring-cyan-300/25"
                            : "border-white/10 bg-[#0F1117]/90 text-[#A0A0A0] hover:border-purple-300/45 hover:bg-purple-400/10 hover:text-white focus:ring-purple-300/20"
                        )}
                        onClick={() => toggleWorkout(workout)}
                      >
                        {workout}
                      </button>
                    );
                  })}
                </div>
                <ErrorText message={errors.workout} />
              </div>

              <div className={cn("grid gap-4", form.smoked === "yes" ? "sm:grid-cols-2" : "sm:grid-cols-1")}>
                <div className="space-y-2">
                  <FieldTitle label="Cigarettes today" />
                  <Select
                    aria-label="Cigarettes today"
                    className={inputClass}
                    value={form.smoked}
                    onChange={(event) => handleSmokedChange(event.target.value as "yes" | "no")}
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </Select>
                </div>

                {form.smoked === "yes" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="space-y-2"
                  >
                    <FieldTitle label="Cigarettes count" />
                    <Input
                      aria-label="Cigarettes count"
                      className={inputClass}
                      inputMode="numeric"
                      min="0"
                      step="1"
                      type="number"
                      value={form.cigarettes}
                      placeholder="0"
                      onChange={(event) => updateFormField("cigarettes", event.target.value)}
                    />
                    <ErrorText message={errors.cigarettes} />
                  </motion.div>
                ) : null}
              </div>

              <div className="space-y-2">
                <FieldTitle label="Reward" />
                <Select
                  aria-label="Reward"
                  className={inputClass}
                  value={form.reward}
                  onChange={(event) => updateFormField("reward", event.target.value)}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </Select>
              </div>

              <div className="space-y-2">
                <FieldTitle label="Notes" />
                <Textarea
                  aria-label="Notes"
                  className={textAreaClass}
                  value={form.notes}
                  placeholder="Optional notes"
                  onChange={(event) => updateFormField("notes", event.target.value)}
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button type="submit" className={cn(primaryButtonClass, "w-full sm:w-auto")}>
                  <Save className="h-4 w-4" aria-hidden />
                  Save
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className={cn(secondaryButtonClass, "w-full sm:w-auto")}
                  onClick={resetForm}
                >
                  Clear
                </Button>
              </div>
            </form>

            {message ? (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-2xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-3 text-sm font-black text-cyan-100 shadow-[0_0_28px_rgba(0,229,255,0.1)]"
              >
                {message}
              </motion.p>
            ) : null}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.45, ease: "easeOut" }}
            className={cn(panelClass, "p-5 sm:p-6")}
          >
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-200/80">Timeline</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight text-white">History</h2>
                <p className="mt-2 text-sm font-semibold text-[#A0A0A0]">Newest records first</p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#A0A0A0]">
                <BarChart3 className="h-4 w-4 text-purple-200" aria-hidden />
                {stats.recordCount} total
              </span>
            </div>

            {sortedRecords.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/12 bg-[#0F1117]/70 p-8 text-center">
                <Sparkles className="mx-auto h-9 w-9 text-cyan-200/70" aria-hidden />
                <p className="mt-4 font-black text-white">No records yet</p>
                <p className="mt-2 text-sm font-semibold text-[#A0A0A0]">Save today&apos;s log to start tracking.</p>
              </div>
            ) : (
              <div className="max-h-[46rem] space-y-3 overflow-y-auto pr-1 scrollbar-soft">
                {sortedRecords.map((record, index) => (
                  <motion.article
                    key={record.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.035, 0.28), duration: 0.28 }}
                    className="group rounded-2xl border border-white/10 bg-[#0F1117]/76 p-4 transition duration-300 hover:border-cyan-300/30 hover:bg-white/[0.055] hover:shadow-[0_0_34px_rgba(0,229,255,0.08)]"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-lg font-black text-white">{formatDisplayDate(record.date)}</p>
                        <p className="mt-1 text-sm font-bold text-cyan-100/80">{formatWorkoutList(record.workout)}</p>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="rounded-full border-white/10 bg-white/[0.06] text-white shadow-none hover:scale-105 hover:border-cyan-300/40 hover:bg-cyan-300/10"
                          onClick={() => handleEdit(record)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          className={dangerButtonClass}
                          onClick={() => handleDelete(record)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                          Delete
                        </Button>
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                      <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
                        <dt className="font-bold text-[#A0A0A0]">Weight</dt>
                        <dd className="mt-1 font-black text-white">{record.weight.toFixed(1)} kg</dd>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
                        <dt className="font-bold text-[#A0A0A0]">Cigarettes</dt>
                        <dd className="mt-1 font-black text-white">
                          {record.smoked || record.cigarettes > 0 ? record.cigarettes : "No"}
                        </dd>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
                        <dt className="font-bold text-[#A0A0A0]">Reward</dt>
                        <dd className="mt-1 font-black text-white">{record.reward ? "Yes" : "No"}</dd>
                      </div>
                    </dl>

                    {record.notes ? (
                      <p className="mt-3 rounded-2xl border border-white/8 bg-black/20 p-3 text-sm font-semibold leading-6 text-[#A0A0A0]">
                        {record.notes}
                      </p>
                    ) : null}
                  </motion.article>
                ))}
              </div>
            )}
          </motion.div>
        </section>
      </motion.main>
    </div>
  );
}
