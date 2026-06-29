"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Upload,
  Link2,
  Globe,
  Brain,
  ChevronDown,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  Sun,
  Moon,
  ScanSearch,
  KeyRound,
} from "lucide-react";
import { useApiKey } from "./hooks/useApiKey";
import ApiKeyModal from "./components/ApiKeyModal";

// ─── Types ────────────────────────────────────────────────────────────────────

type InputMode = "text" | "file" | "url" | "website";

interface AnalysisResult {
  percentage: number;
  confidence: "low" | "medium" | "high";
  indicators: string[];
  styleAnalysis: string;
  verdict: string;
}

// ─── Gauge Component ──────────────────────────────────────────────────────────

function getGaugeColor(pct: number): string {
  if (pct <= 30) return "#22c55e";
  if (pct <= 60) return "#f59e0b";
  if (pct <= 80) return "#f97316";
  return "#ef4444";
}

function getGaugeGlowClass(pct: number): string {
  if (pct <= 30) return "gauge-glow-green";
  if (pct <= 60) return "gauge-glow-amber";
  if (pct <= 80) return "gauge-glow-orange";
  return "gauge-glow-red";
}

function AnalysisGauge({ percentage, isDark }: { percentage: number; isDark: boolean }) {
  const radius = 66;
  const strokeWidth = 9;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;

  const [displayPct, setDisplayPct] = useState(0);

  useEffect(() => {
    let frame: number;
    let start: number | null = null;
    const duration = 1400;

    function animate(timestamp: number) {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayPct(Math.round(eased * percentage));
      if (progress < 1) frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [percentage]);

  const strokeDashoffset = circumference - (displayPct / 100) * circumference;
  const color = getGaugeColor(percentage);

  return (
    <div className="relative flex items-center justify-center w-[160px] h-[160px]">
      <svg
        width="160"
        height="160"
        viewBox="0 0 160 160"
        className="overflow-visible"
      >
        {/* Background track */}
        <circle
          cx="80"
          cy="80"
          r={normalizedRadius}
          fill="none"
          stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"}
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <motion.circle
          cx="80"
          cy="80"
          r={normalizedRadius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 80 80)"
          className={getGaugeGlowClass(percentage)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-[40px] font-bold leading-none tabular-nums"
          style={{ color }}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          {displayPct}%
        </motion.span>
        <span className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 tracking-wider uppercase">
          AI likelihood
        </span>
      </div>
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="2.5"
      />
      <path
        className="orbital"
        d="M12 3a9 9 0 0 1 9 9"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ─── Tab Button ───────────────────────────────────────────────────────────────

interface TabButtonProps {
  id: InputMode;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

function TabButton({ id, label, icon, active, onClick }: TabButtonProps) {
  void id;
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
        active
          ? "text-gray-900 dark:text-gray-100"
          : "text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
      }`}
    >
      <span
        className={`transition-colors ${active ? "text-indigo-600 dark:text-indigo-400" : "text-gray-400 dark:text-gray-500"}`}
      >
        {icon}
      </span>
      {label}
      {active && (
        <motion.div
          layoutId="activeTab"
          className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-indigo-500 to-violet-500"
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
        />
      )}
    </button>
  );
}

// ─── Confidence Badge ─────────────────────────────────────────────────────────

function ConfidenceBadge({
  confidence,
}: {
  confidence: "low" | "medium" | "high";
}) {
  const styles = {
    low: "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-200 dark:border-yellow-500/20",
    medium: "bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-500/20",
    high: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20",
  };
  return (
    <span
      className={`text-xs font-medium px-2.5 py-1 rounded-full border ${styles[confidence]}`}
    >
      {confidence} confidence
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [mode, setMode] = useState<InputMode>("text");
  const [textInput, setTextInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Analyzing…");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [pagesScanned, setPagesScanned] = useState<number | null>(null);
  const [showInsights, setShowInsights] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);

  const { key, hasKey, loaded: keyLoaded, save: saveKey, clear: clearKey } = useApiKey();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = stored ? stored === "dark" : prefersDark;
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setShowInsights(false);
    setPagesScanned(null);
  }, []);

  const handleModeChange = (newMode: InputMode) => {
    setMode(newMode);
    reset();
  };

  const handleFile = useCallback(
    (f: File) => {
      setFile(f);
      setError(null);
      if (result) reset();
    },
    [result, reset]
  );

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const analyze = async () => {
    // Gentle gate: prompt for a key instead of erroring out.
    if (!key) {
      setShowKeyModal(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    setShowInsights(false);
    setPagesScanned(null);
    setLoadingLabel(mode === "website" ? "Scanning website…" : "Analyzing…");

    try {
      let text = "";

      if (mode === "text") {
        text = textInput.trim();
        if (!text) throw new Error("Please enter some text to analyze.");
      } else if (mode === "url") {
        const url = urlInput.trim();
        if (!url) throw new Error("Please enter a URL.");
        const res = await fetch("/api/extract-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to fetch URL.");
        text = data.text;
      } else if (mode === "file") {
        if (!file) throw new Error("Please select a file.");
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/extract-file", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to process file.");
        text = data.text;
      } else if (mode === "website") {
        const url = urlInput.trim();
        if (!url) throw new Error("Please enter a website URL.");
        const res = await fetch("/api/extract-website", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to scan website.");
        text = data.text;
        setPagesScanned(data.pagesScanned ?? null);
        setLoadingLabel(`Analyzing ${data.pagesScanned} pages…`);
      }

      if (text.trim().length < 50) {
        throw new Error(
          "The content is too short to analyze (minimum 50 characters)."
        );
      }

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-anthropic-key": key },
        body: JSON.stringify({ text, mode: mode === "website" ? "website" : "document" }),
      });
      const data = await res.json();
      if (!res.ok) {
        // A rejected/missing key sends the user back to the key modal.
        if (res.status === 401) setShowKeyModal(true);
        throw new Error(data.error || "Analysis failed.");
      }

      setResult(data as AnalysisResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const canAnalyze = () => {
    if (isLoading) return false;
    if (mode === "text") return textInput.trim().length >= 50;
    if (mode === "url") return urlInput.trim().length > 0;
    if (mode === "file") return file !== null;
    if (mode === "website") return urlInput.trim().length > 0;
    return false;
  };

  return (
    <div className="bg-glow min-h-screen py-16 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center space-y-3"
        >
          <div className="flex items-center justify-center gap-2.5 mb-4 relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200">
              <Brain size={18} className="text-white" />
            </div>
            <span className="text-sm font-semibold tracking-widest text-gray-400 dark:text-gray-500 uppercase">
              AI Detector
            </span>
            <div className="absolute right-0 flex items-center gap-1">
              <button
                onClick={() => setShowKeyModal(true)}
                aria-label="API key settings"
                className="relative w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <KeyRound size={16} />
                {keyLoaded && !hasKey && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-zinc-900" />
                )}
              </button>
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            <span className="text-gray-900 dark:text-gray-100">Was this written</span>
            <br />
            <span className="gradient-text">by a machine?</span>
          </h1>
          <p className="text-gray-400 dark:text-gray-500 text-base max-w-md mx-auto leading-relaxed">
            Paste text, upload a document, or drop a URL — we&apos;ll reveal
            the probability of AI authorship.
          </p>
        </motion.div>

        {/* ── Input Card ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="glass-card rounded-2xl overflow-hidden"
        >
          {/* Tabs */}
          <div className="flex border-b border-gray-100 dark:border-white/6">
            <TabButton
              id="text"
              label="Text"
              icon={<FileText size={15} />}
              active={mode === "text"}
              onClick={() => handleModeChange("text")}
            />
            <TabButton
              id="file"
              label="File"
              icon={<Upload size={15} />}
              active={mode === "file"}
              onClick={() => handleModeChange("file")}
            />
            <TabButton
              id="url"
              label="URL"
              icon={<Link2 size={15} />}
              active={mode === "url"}
              onClick={() => handleModeChange("url")}
            />
            <TabButton
              id="website"
              label="Website"
              icon={<Globe size={15} />}
              active={mode === "website"}
              onClick={() => handleModeChange("website")}
            />
          </div>

          {/* Input Area */}
          <div className="p-5">
            <AnimatePresence mode="wait">
              {mode === "text" && (
                <motion.div
                  key="text"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <textarea
                    ref={textareaRef}
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      if (result) reset();
                    }}
                    placeholder="Paste your content here… (minimum 50 characters)"
                    className="w-full h-48 bg-transparent text-gray-700 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600 text-sm leading-relaxed resize-none outline-none"
                    spellCheck={false}
                  />
                  {textInput.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-0.5 flex-1 bg-gray-100 dark:bg-white/8 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-300 dark:bg-indigo-500 rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min((textInput.length / 500) * 100, 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs text-gray-300 dark:text-gray-600 tabular-nums">
                        {textInput.length.toLocaleString()} chars
                      </span>
                    </div>
                  )}
                </motion.div>
              )}

              {mode === "file" && (
                <motion.div
                  key="file"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={onDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`h-48 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200 ${
                      isDragging
                        ? "border-indigo-400 bg-indigo-50 dark:bg-indigo-500/10"
                        : file
                          ? "border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/60 dark:bg-indigo-500/8"
                          : "border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50/60 dark:hover:bg-white/4"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".txt,.md,.mdx,.html,.htm,.pdf,.docx,.doc,.json,.csv"
                      onChange={onFileChange}
                      className="hidden"
                    />
                    {file ? (
                      <>
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
                          <FileText size={20} className="text-indigo-500 dark:text-indigo-400" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                            {(file.size / 1024).toFixed(1)} KB · Click to change
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/8 flex items-center justify-center">
                          <Upload size={20} className="text-gray-400 dark:text-gray-500" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm text-gray-400 dark:text-gray-500">
                            Drop a file here, or{" "}
                            <span className="text-indigo-500 dark:text-indigo-400">browse</span>
                          </p>
                          <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">
                            TXT · MD · PDF · DOCX · HTML · CSV
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {mode === "url" && (
                <motion.div
                  key="url"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                  className="h-48 flex flex-col justify-center gap-4"
                >
                  <div>
                    <label className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-medium block mb-2">
                      Page URL
                    </label>
                    <div className="flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 focus-within:border-indigo-300 dark:focus-within:border-indigo-500/50 transition-colors">
                      <Link2 size={15} className="text-gray-400 dark:text-gray-500 shrink-0" />
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => {
                          setUrlInput(e.target.value);
                          if (result) reset();
                        }}
                        placeholder="https://example.com/article"
                        className="flex-1 bg-transparent text-gray-700 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600 text-sm outline-none"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && canAnalyze()) analyze();
                        }}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-gray-300 dark:text-gray-600 leading-relaxed">
                    We&apos;ll fetch the page content and extract the main text
                    for analysis. Works best with articles and blog posts.
                  </p>
                </motion.div>
              )}

              {mode === "website" && (
                <motion.div
                  key="website"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                  className="h-48 flex flex-col justify-center gap-4"
                >
                  <div>
                    <label className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-medium block mb-2">
                      Website URL
                    </label>
                    <div className="flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 focus-within:border-indigo-300 dark:focus-within:border-indigo-500/50 transition-colors">
                      <Globe size={15} className="text-gray-400 dark:text-gray-500 shrink-0" />
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => {
                          setUrlInput(e.target.value);
                          if (result) reset();
                        }}
                        placeholder="https://example.com"
                        className="flex-1 bg-transparent text-gray-700 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600 text-sm outline-none"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && canAnalyze()) analyze();
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-start gap-2 bg-indigo-50 dark:bg-indigo-500/8 border border-indigo-100 dark:border-indigo-500/15 rounded-xl px-3.5 py-2.5">
                    <ScanSearch size={13} className="text-indigo-400 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-500 dark:text-indigo-400 leading-relaxed">
                      We&apos;ll crawl up to 6 pages — homepage, key content
                      pages, and more — to assess whether the whole site was
                      AI-generated.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mx-5 mb-4"
              >
                <div className="flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl px-4 py-3">
                  <AlertCircle
                    size={15}
                    className="text-red-400 dark:text-red-400 shrink-0 mt-0.5"
                  />
                  <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Analyze Button */}
          <div className="px-5 pb-5">
            <button
              onClick={analyze}
              disabled={!canAnalyze()}
              className="gradient-btn w-full h-12 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Spinner />
                  <span>{loadingLabel}</span>
                </>
              ) : (
                <>
                  <span>{mode === "website" ? "Scan Website" : "Analyze Content"}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
            {keyLoaded && !hasKey && (
              <button
                onClick={() => setShowKeyModal(true)}
                className="mt-3 mx-auto flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors cursor-pointer"
              >
                <KeyRound size={12} />
                Add your Anthropic API key to get started
              </button>
            )}
          </div>
        </motion.div>

        {/* ── Results ── */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{
                duration: 0.4,
                type: "spring",
                stiffness: 300,
                damping: 25,
              }}
              className="glass-card rounded-2xl p-6 space-y-6"
            >
              {/* Gauge + Verdict */}
              <div className="flex items-center gap-6">
                <AnalysisGauge percentage={result.percentage} isDark={isDark} />
                <div className="flex-1 space-y-3">
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-base font-semibold text-gray-800 dark:text-gray-100 leading-snug"
                  >
                    {result.verdict}
                  </motion.p>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.35 }}
                    className="flex items-center gap-2 flex-wrap"
                  >
                    <ConfidenceBadge confidence={result.confidence} />
                    {pagesScanned !== null && (
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full border bg-gray-50 dark:bg-white/5 text-gray-400 dark:text-gray-500 border-gray-200 dark:border-white/10 flex items-center gap-1.5">
                        <Globe size={11} />
                        {pagesScanned} {pagesScanned === 1 ? "page" : "pages"} scanned
                      </span>
                    )}
                  </motion.div>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-gray-100 dark:bg-white/6" />

              {/* Insights Toggle */}
              <div>
                <button
                  onClick={() => setShowInsights((v) => !v)}
                  className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors w-full"
                >
                  <motion.div
                    animate={{ rotate: showInsights ? 180 : 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <ChevronDown size={16} />
                  </motion.div>
                  <span>
                    {showInsights ? "Hide" : "Show"} analysis insights
                  </span>
                </button>

                <AnimatePresence>
                  {showInsights && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="pt-5 space-y-5">
                        {/* Indicators */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-300 dark:text-gray-600 uppercase tracking-widest mb-3">
                            Key Indicators
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {result.indicators.map((indicator, i) => (
                              <motion.span
                                key={i}
                                initial={{ opacity: 0, scale: 0.88 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{
                                  delay: 0.05 + i * 0.07,
                                  type: "spring",
                                  stiffness: 400,
                                  damping: 25,
                                }}
                                className="px-3 py-1.5 rounded-full text-xs bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400"
                              >
                                {indicator}
                              </motion.span>
                            ))}
                          </div>
                        </div>

                        {/* Style Analysis */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-300 dark:text-gray-600 uppercase tracking-widest mb-3">
                            Style Analysis
                          </h3>
                          <motion.p
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed"
                          >
                            {result.styleAnalysis}
                          </motion.p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Reset */}
              <div className="pt-1">
                <button
                  onClick={reset}
                  className="flex items-center gap-1.5 text-xs text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 transition-colors"
                >
                  <RotateCcw size={12} />
                  Analyze again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Footer ── */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-xs text-gray-300 dark:text-gray-600 pb-4"
        >
          Powered by <a href="https://simeonivanov.dev">Simeon Ivanov</a>
        </motion.p>
      </div>

      <ApiKeyModal
        open={showKeyModal}
        currentKey={key}
        onClose={() => setShowKeyModal(false)}
        onSave={saveKey}
        onClear={clearKey}
      />
    </div>
  );
}
