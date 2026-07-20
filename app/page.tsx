"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Database,
  Zap,
  Cloud,
  CreditCard,
  Smartphone,
  Files,
  Terminal,
  CheckCircle2,
  ArrowRight,
  Layers,
  Globe,
  Copy,
  ChevronRight,
  Code2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

// --- Types & Data ---

type TechItem = {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: "database" | "state" | "storage" | "infra";
};

type FileNode = {
  name: string;
  type: "file" | "folder";
  children?: FileNode[];
};

type Option = {
  label: string;
  toast: string;
  tech: TechItem | null;
  files: FileNode | null;
};

type Question = {
  id: number;
  question: string;
  options: Option[];
};

const INITIAL_FILE_TREE: FileNode[] = [
  { name: "app", type: "folder", children: [{ name: "layout.tsx", type: "file" }, { name: "page.tsx", type: "file" }] },
  { name: "components", type: "folder", children: [] },
  { name: "lib", type: "folder", children: [] },
];

const QUESTIONS: Question[] = [
  {
    id: 1,
    question: "When a user logs in, are they mostly interacting with their own private stuff, or things created by others?",
    options: [
      {
        label: "Private Dashboard",
        toast: "Provisioning Row-Level Security (RLS) on PostgreSQL...",
        tech: { id: "pg", name: "PostgreSQL + RLS", icon: <Database className="w-4 h-4" />, category: "database" },
        files: { name: "middleware.ts", type: "file" },
      },
      {
        label: "Community Feed",
        toast: "Spinning up Redis caching for high-concurrency reads...",
        tech: { id: "redis", name: "Redis Cache", icon: <Zap className="w-4 h-4" />, category: "infra" },
        files: { name: "redis.ts", type: "file" },
      },
    ],
  },
  {
    id: 2,
    question: "Does the screen need to update instantly if someone else changes something, or is a page refresh fine?",
    options: [
      {
        label: "Instantly",
        toast: "Configuring WebSockets for live updates...",
        tech: { id: "ws", name: "WebSockets", icon: <Globe className="w-4 h-4" />, category: "infra" },
        files: { name: "socket-server.ts", type: "file" },
      },
      {
        label: "Refresh is fine",
        toast: "Optimizing React Query fetch/cache strategy...",
        tech: { id: "rq", name: "React Query", icon: <Zap className="w-4 h-4" />, category: "state" },
        files: { name: "queries.ts", type: "file" },
      },
    ],
  },
  {
    id: 3,
    question: "Will users upload photos or videos?",
    options: [
      {
        label: "Yes, lots of media",
        toast: "Connecting object storage & presigned upload URLs...",
        tech: { id: "s3", name: "S3 / R2 Object Storage", icon: <Cloud className="w-4 h-4" />, category: "storage" },
        files: { name: "api/upload/route.ts", type: "file" },
      },
      {
        label: "Just text",
        toast: "Skipping blob storage entirely.",
        tech: null,
        files: null,
      },
    ],
  },
  {
    id: 4,
    question: "Does this connect to the outside world (charging money, sending emails)?",
    options: [
      {
        label: "Yes, fully integrated",
        toast: "Mounting Stripe webhooks & transactional email...",
        tech: { id: "stripe", name: "Stripe + Resend", icon: <CreditCard className="w-4 h-4" />, category: "infra" },
        files: { name: "workers", type: "folder", children: [{ name: "billing.ts", type: "file" }] },
      },
      {
        label: "No, standalone",
        toast: "Keeping the stack lean, no external integrations.",
        tech: null,
        files: null,
      },
    ],
  },
  {
    id: 5,
    question: "Are they using this at a desk or on the go with bad signal?",
    options: [
      {
        label: "At a desk",
        toast: "Standard fetch-on-load is enough here.",
        tech: null,
        files: null,
      },
      {
        label: "Bad signal / offline",
        toast: "Enabling local-first sync with IndexedDB...",
        tech: { id: "idb", name: "IndexedDB Local-First Sync", icon: <Smartphone className="w-4 h-4" />, category: "state" },
        files: { name: "sync-worker.ts", type: "file" },
      },
    ],
  },
];

// --- Sub-Components ---

const FileTreeUI = ({ nodes, depth = 0 }: { nodes: FileNode[]; depth?: number }) => {
  return (
    <div className="flex flex-col space-y-1">
      {nodes.map((node, i) => (
        <div key={i} style={{ paddingLeft: `${depth * 12}px` }}>
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 group cursor-default">
            {node.type === "folder" ? <ChevronRight className="w-3 h-3 text-blue-400" /> : <Code2 className="w-3 h-3 text-zinc-500" />}
            <span className={node.type === "folder" ? "text-zinc-200" : ""}>{node.name}</span>
          </div>
          {node.children && <FileTreeUI nodes={node.children} depth={depth + 1} />}
        </div>
      ))}
    </div>
  );
};

const Toast = ({ message }: { message: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 20, scale: 0.9 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9 }}
    className="fixed bottom-8 left-1/4 -translate-x-1/2 z-50 bg-zinc-900 border border-zinc-800 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3"
  >
    <div className="bg-emerald-500/20 p-1 rounded-full">
      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
    </div>
    <p className="text-sm font-medium">{message}</p>
  </motion.div>
);

// --- Main Component ---

export default function VaulterStudio() {
  const [step, setStep] = useState(0); // 0: brain dump, 1-5: questions, 6: finished
  const [userInput, setUserInput] = useState("");
  const [techStack, setTechStack] = useState<TechItem[]>([]);
  const [fileTree, setFileTree] = useState<FileNode[]>(INITIAL_FILE_TREE);
  const [answers, setAnswers] = useState<{ question: string; choice: string }[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [godPrompt, setGodPrompt] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const handleSelection = (option: Option) => {
    const question = QUESTIONS[step - 1];
    const nextAnswers = [...answers, { question: question.question, choice: option.label }];
    const nextTechStack = option.tech ? [...techStack, option.tech] : techStack;
    const nextFileTree = option.files ? [...fileTree, option.files] : fileTree;

    setAnswers(nextAnswers);
    setTechStack(nextTechStack);
    setFileTree(nextFileTree);
    setToast(option.toast);
    setTimeout(() => setToast(null), 2500);

    if (step < 5) {
      setStep(step + 1);
    } else {
      setStep(6);
      generateFinalPrompt(nextTechStack, nextAnswers);
    }
  };

  const generateFinalPrompt = async (
    finalTechStack: TechItem[],
    finalAnswers: { question: string; choice: string }[]
  ) => {
    setIsTyping(true);
    setGenError(null);
    setGodPrompt("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea: userInput,
          techStack: finalTechStack.map((t) => ({ name: t.name, category: t.category })),
          answers: finalAnswers,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(await res.text());
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setGodPrompt(acc);
      }
    } catch (err) {
      setGenError((err as Error).message || "Generation failed.");
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="h-screen w-full flex bg-white dark:bg-zinc-950 overflow-hidden text-zinc-900 dark:text-zinc-100">
      <AnimatePresence>{toast && <Toast message={toast} />}</AnimatePresence>

      {/* LEFT PANEL: The Interrogation */}
      <div className="w-1/2 h-full p-12 flex flex-col justify-center relative border-r border-zinc-200 dark:border-zinc-800">
        <div className="max-w-lg mx-auto w-full">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <h1 className="text-4xl font-bold tracking-tight">What are we building?</h1>
                  <p className="text-zinc-500">Describe your app idea in plain English. Don&apos;t worry about technical terms.</p>
                </div>
                <textarea
                  className="w-full h-40 p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none font-medium"
                  placeholder="e.g. A marketplace for high-end digital art where users can auction items in real-time..."
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                />
                <button
                  onClick={() => setStep(1)}
                  disabled={!userInput.trim()}
                  className="w-full py-4 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  Generate Architecture <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {step >= 1 && step <= 5 && (
              <motion.div
                key={`step${step}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold rounded-md uppercase tracking-wider">
                    Step {step} of 5
                  </span>
                </div>
                <h2 className="text-3xl font-bold leading-tight">{QUESTIONS[step - 1].question}</h2>
                <div className="grid grid-cols-1 gap-4">
                  {QUESTIONS[step - 1].options.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelection(opt)}
                      className="group p-6 text-left border border-zinc-200 dark:border-zinc-800 rounded-2xl hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-500/5 transition-all flex items-center justify-between"
                    >
                      <span className="text-lg font-semibold">{opt.label}</span>
                      <ChevronRight className="w-5 h-5 text-zinc-400 group-hover:text-blue-500 transition-colors" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-6"
              >
                <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold">{isTyping ? "Reasoning through your architecture..." : "Architecture Locked."}</h2>
                  <p className="text-zinc-500">
                    {isTyping
                      ? "The model is writing your brief live, on the right, grounded in exactly what you answered."
                      : "Your God Prompt has been engineered. Copy it into any AI to start building."}
                  </p>
                  {genError && <p className="text-red-500 text-sm font-mono">{genError}</p>}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(godPrompt);
                    setToast("Copied to clipboard!");
                    setTimeout(() => setToast(null), 2000);
                  }}
                  disabled={isTyping || !godPrompt}
                  className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 mx-auto disabled:opacity-40"
                >
                  <Copy className="w-4 h-4" /> Copy God Prompt
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* RIGHT PANEL: The Live Canvas */}
      <div className="w-1/2 h-full bg-zinc-950 p-8 flex flex-col gap-6 overflow-hidden">
        {/* Header Indicators */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${step > 0 ? "bg-emerald-500 animate-pulse" : "bg-zinc-700"}`} />
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
                Engine Status: {isTyping ? "Generating" : step > 0 ? "Ready" : "Idle"}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-zinc-800" />
            <div className="w-3 h-3 rounded-full bg-zinc-800" />
            <div className="w-3 h-3 rounded-full bg-zinc-800" />
          </div>
        </div>

        {/* Tech Stack Grid */}
        <div className="grid grid-cols-2 gap-3">
          <AnimatePresence>
            {techStack.map((tech) => (
              <motion.div
                key={tech.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.02 }}
                className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center gap-3"
              >
                <div className="p-2 bg-zinc-800 rounded-md text-blue-400">{tech.icon}</div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-zinc-500 font-mono uppercase">{tech.category}</span>
                  <span className="text-sm font-bold text-zinc-200">{tech.name}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {techStack.length === 0 && (
            <div className="col-span-2 py-8 border-2 border-dashed border-zinc-900 rounded-2xl flex flex-col items-center justify-center text-zinc-700">
              <Layers className="w-8 h-8 mb-2" />
              <p className="text-xs font-mono uppercase tracking-widest">Waiting for blueprint...</p>
            </div>
          )}
        </div>

        {/* Bottom Section: File Tree & Terminal */}
        <div className="flex-1 min-h-0 flex gap-6">
          {/* File Tree */}
          <div className="w-1/3 bg-zinc-900/50 rounded-xl border border-zinc-900 p-4 overflow-y-auto">
            <div className="flex items-center gap-2 mb-4">
              <Files className="w-4 h-4 text-zinc-500" />
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-tight">Explorer</span>
            </div>
            <FileTreeUI nodes={fileTree} />
          </div>

          {/* Terminal / Markdown */}
          <div className="flex-1 bg-black rounded-xl border border-zinc-800 overflow-hidden flex flex-col">
            <div className="p-2 border-b border-zinc-900 flex items-center gap-2 px-4 bg-zinc-900/30">
              <Terminal className="w-3 h-3 text-zinc-500" />
              <span className="text-[10px] font-mono text-zinc-500">god-prompt.md</span>
            </div>
            <div className="p-6 overflow-y-auto font-mono text-sm scrollbar-hide">
              {step === 0 ? (
                <div className="flex items-center gap-2 text-zinc-600">
                  <span className="animate-pulse">_</span>
                  <span>Waiting for input...</span>
                </div>
              ) : (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{godPrompt || (isTyping ? "Calling the model..." : "Waiting for your answers...")}</ReactMarkdown>
                  {isTyping && <span className="inline-block w-2 h-4 bg-blue-500 animate-pulse ml-1" />}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
