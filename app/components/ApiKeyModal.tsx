"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  KeyRound,
  Eye,
  EyeOff,
  Check,
  X,
  AlertCircle,
  Trash2,
  ExternalLink,
} from "lucide-react";

type TestStatus = "idle" | "testing" | "valid" | "invalid";

interface ApiKeyModalProps {
  open: boolean;
  currentKey: string | null;
  onClose: () => void;
  onSave: (key: string) => void;
  onClear: () => void;
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" />
      <path
        d="M12 3a9 9 0 0 1 9 9"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The interactive form. Mounted fresh each time the modal opens, so its state
 * seeds from props via lazy initializers — no re-seeding effect needed.
 */
function KeyForm({
  currentKey,
  onClose,
  onSave,
  onClear,
}: Omit<ApiKeyModalProps, "open">) {
  const [value, setValue] = useState(() => currentKey ?? "");
  const [reveal, setReveal] = useState(false);
  const [status, setStatus] = useState<TestStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the field once the open animation has started.
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(t);
  }, []);

  const handleChange = (next: string) => {
    setValue(next);
    // Any edit invalidates a prior test result.
    setStatus("idle");
    setMessage(null);
  };

  const test = async () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setStatus("testing");
    setMessage(null);
    try {
      const res = await fetch("/api/validate-key", {
        method: "POST",
        headers: { "x-anthropic-key": trimmed },
      });
      const data = await res.json();
      if (data.valid) {
        setStatus("valid");
        setMessage("Key verified — ready to save.");
      } else {
        setStatus("invalid");
        setMessage(data.error ?? "This key could not be verified.");
      }
    } catch {
      setStatus("invalid");
      setMessage("Network error while testing the key. Please try again.");
    }
  };

  const save = () => {
    if (status !== "valid") return;
    onSave(value.trim());
    onClose();
  };

  const remove = () => {
    onClear();
    setValue("");
    setStatus("idle");
    setMessage(null);
  };

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-2.5 mb-1">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200 dark:shadow-none">
          <KeyRound size={17} className="text-white" />
        </div>
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Anthropic API key
        </h2>
      </div>
      <p className="text-sm text-gray-400 dark:text-gray-500 leading-relaxed mb-5">
        Your key is stored only in this browser and sent directly to Anthropic to
        run the analysis.{" "}
        <a
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noreferrer"
          className="text-indigo-500 dark:text-indigo-400 inline-flex items-center gap-0.5 hover:underline"
        >
          Get a key <ExternalLink size={11} />
        </a>
      </p>

      {/* Input */}
      <label className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-medium block mb-2">
        Secret key
      </label>
      <div className="flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 focus-within:border-indigo-300 dark:focus-within:border-indigo-500/50 transition-colors">
        <input
          ref={inputRef}
          type={reveal ? "text" : "password"}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && status !== "testing") {
              if (status === "valid") save();
              else test();
            }
          }}
          placeholder="sk-ant-..."
          autoComplete="off"
          spellCheck={false}
          className="flex-1 bg-transparent text-gray-700 dark:text-gray-200 placeholder-gray-300 dark:placeholder-gray-600 text-sm outline-none font-mono"
        />
        <button
          type="button"
          onClick={() => setReveal((v) => !v)}
          aria-label={reveal ? "Hide key" : "Show key"}
          className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors cursor-pointer shrink-0"
        >
          {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>

      {/* Status message */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div
              className={`flex items-start gap-2 mt-3 text-sm ${
                status === "valid"
                  ? "text-green-600 dark:text-green-400"
                  : "text-red-500 dark:text-red-400"
              }`}
            >
              {status === "valid" ? (
                <Check size={15} className="shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
              )}
              <span>{message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actions */}
      <div className="flex items-center gap-2.5 mt-6">
        <button
          onClick={test}
          disabled={!value.trim() || status === "testing"}
          className="flex-1 h-11 rounded-xl text-sm font-semibold border border-gray-200 dark:border-white/12 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          {status === "testing" ? "Testing…" : "Test connection"}
        </button>
        <button
          onClick={save}
          disabled={status !== "valid"}
          className="gradient-btn flex-1 h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
        >
          {status === "testing" ? <Spinner /> : <Check size={16} />}
          Save key
        </button>
      </div>

      {/* Remove existing key */}
      {currentKey && (
        <button
          onClick={remove}
          className="mt-4 flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
        >
          <Trash2 size={12} />
          Remove saved key
        </button>
      )}
    </>
  );
}

export default function ApiKeyModal({
  open,
  currentKey,
  onClose,
  onSave,
  onClear,
}: ApiKeyModalProps) {
  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Dialog */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Anthropic API key"
            className="glass-card relative w-full max-w-md rounded-2xl p-6"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors cursor-pointer z-10"
            >
              <X size={16} />
            </button>

            <KeyForm
              currentKey={currentKey}
              onClose={onClose}
              onSave={onSave}
              onClear={onClear}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
