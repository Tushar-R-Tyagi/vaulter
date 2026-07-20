"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Database,
  Zap,
  Cloud,
  CreditCard,
  Files,
  Terminal,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Globe,
  Copy,
  ChevronRight,
  Code2,
  Download,
  RotateCcw,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

// --- Types & Data ---

type TechItem = {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: "database" | "state" | "storage" | "infra";
  kind: "technology" | "capability";
};

type FileNode = {
  name: string;
  type: "file" | "folder";
  children?: FileNode[];
};

type Invariant = {
  id: string;
  kind: "ALWAYS" | "NEVER";
  text: string;
};

type RedTeamInvariant = Invariant & { why_it_matters?: string; severity?: string };

type Option = {
  label: string;
  toast: string;
  tech: TechItem | null;
  files: FileNode | null;
  invariants: Invariant[];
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
    question: "Does money move through this — do people pay you, or do you pay anyone out?",
    options: [
      {
        label: "Yes, people pay",
        toast: "Locking payment invariants: exactly-once entitlement...",
        tech: { id: "stripe", name: "Stripe", icon: <CreditCard className="w-4 h-4" />, category: "infra", kind: "technology" },
        files: { name: "app/api/webhooks/stripe/route.ts", type: "file" },
        invariants: [
          { id: "INV-PAY-1", kind: "NEVER", text: "A payment webhook delivered twice grants two entitlement periods." },
          { id: "INV-PAY-2", kind: "ALWAYS", text: "Every balance change is an append-only ledger row; balance is derived, never overwritten." },
          { id: "INV-PAY-3", kind: "ALWAYS", text: "A refund or chargeback revokes access within 5 minutes." },
        ],
      },
      {
        label: "No, it's free",
        toast: "Skipping billing. Access control still applies.",
        tech: null,
        files: null,
        invariants: [],
      },
    ],
  },
  {
    id: 2,
    question: "Can people see or edit things that other people created?",
    options: [
      {
        label: "Yes, shared data",
        toast: "Enforcing tenant isolation by construction (Postgres RLS)...",
        tech: { id: "postgres", name: "PostgreSQL", icon: <Database className="w-4 h-4" />, category: "database", kind: "technology" },
        files: { name: "db/policies.sql", type: "file" },
        invariants: [
          { id: "INV-TEN-1", kind: "NEVER", text: "A request authenticated as account A returns any row owned by account B." },
          { id: "INV-TEN-2", kind: "ALWAYS", text: "Requesting another account's record returns 404, not 403 — existence is not leaked." },
          { id: "INV-TEN-3", kind: "ALWAYS", text: "Every row that belongs to someone hangs off an owner ID, from the first migration." },
        ],
      },
      {
        label: "No, private only",
        toast: "Still isolating by owner. Private today, shared tomorrow.",
        tech: { id: "postgres", name: "PostgreSQL", icon: <Database className="w-4 h-4" />, category: "database", kind: "technology" },
        files: { name: "db/policies.sql", type: "file" },
        invariants: [{ id: "INV-TEN-1", kind: "NEVER", text: "A request authenticated as account A returns any row owned by account B." }],
      },
    ],
  },
  {
    id: 3,
    question: "What can a total stranger with no account do — sign up, upload, send you something?",
    options: [
      {
        label: "Yes, open to the public",
        toast: "Capping the blast radius of anonymous traffic...",
        tech: { id: "rate-limit", name: "rate-limit anonymous requests", icon: <Globe className="w-4 h-4" />, category: "infra", kind: "capability" },
        files: { name: "middleware.ts", type: "file" },
        invariants: [
          { id: "INV-ABUSE-1", kind: "ALWAYS", text: "Anonymous endpoints are rate-limited per IP, and request bodies have a hard size cap." },
          { id: "INV-ABUSE-2", kind: "NEVER", text: "An unauthenticated request triggers an operation that costs money." },
        ],
      },
      {
        label: "Nothing, invite only",
        toast: "Closed surface. Keeping the perimeter small.",
        tech: null,
        files: null,
        invariants: [{ id: "INV-ABUSE-2", kind: "NEVER", text: "An unauthenticated request triggers an operation that costs money." }],
      },
    ],
  },
  {
    id: 4,
    question: "Does it call an AI model — and if so, who pays for those calls, you or the user?",
    options: [
      {
        label: "Yes, and I pay",
        toast: "Installing a hard spend cap enforced BEFORE the provider call...",
        tech: { id: "spend-cap", name: "per-account AI spend cap", icon: <Zap className="w-4 h-4" />, category: "infra", kind: "capability" },
        files: { name: "lib/spend-guard.ts", type: "file" },
        invariants: [
          { id: "INV-LLM-1", kind: "NEVER", text: "A provider call is made before the caller's remaining budget has been checked." },
          { id: "INV-LLM-2", kind: "NEVER", text: "The provider API key appears in a client bundle, a log line, or an error response." },
          { id: "INV-LLM-3", kind: "ALWAYS", text: "Model output is treated as untrusted input before it reaches a database, shell, browser, or tool." },
        ],
      },
      {
        label: "No AI features",
        toast: "No model spend to contain.",
        tech: null,
        files: null,
        invariants: [],
      },
    ],
  },
  {
    id: 5,
    question: "What would you hate to see screenshotted on X — and roughly where do your users live?",
    options: [
      {
        label: "Personal data, EU users",
        toast: "Adding retention, deletion path, and lawful-basis requirements...",
        tech: { id: "data-lifecycle", name: "personal-data retention and deletion", icon: <Cloud className="w-4 h-4" />, category: "storage", kind: "capability" },
        files: { name: "docs/data-retention.md", type: "file" },
        invariants: [
          { id: "INV-PII-1", kind: "ALWAYS", text: "Every personal field has a stated retention period and a working deletion path." },
          { id: "INV-PII-2", kind: "NEVER", text: "Personal data or secrets appear in logs, error messages, or URL query strings." },
        ],
      },
      {
        label: "Nothing sensitive",
        toast: "Minimal data surface. Logging hygiene still enforced.",
        tech: null,
        files: null,
        invariants: [{ id: "INV-PII-2", kind: "NEVER", text: "Personal data or secrets appear in logs, error messages, or URL query strings." }],
      },
    ],
  },
];

// --- Sub-Components ---

const FileTreeUI = ({ nodes, depth = 0, parentPath = "" }: { nodes: FileNode[]; depth?: number; parentPath?: string }) => {
  return (
    <div className="flex flex-col space-y-1">
      {nodes.map((node) => {
        const path = `${parentPath}/${node.name}`;
        return (
          <div key={path} style={{ paddingLeft: `${depth * 12}px` }}>
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 group cursor-default">
              {node.type === "folder" ? <ChevronRight className="w-3 h-3 text-blue-400" /> : <Code2 className="w-3 h-3 text-zinc-500" />}
              <span className={node.type === "folder" ? "text-zinc-200" : ""}>{node.name}</span>
            </div>
            {node.children && <FileTreeUI nodes={node.children} depth={depth + 1} parentPath={path} />}
          </div>
        );
      })}
    </div>
  );
};

// Splits a slash-containing file name ("app/api/upload/route.ts") into a nested FileNode chain.
const nestPath = (fullName: string): FileNode => {
  const parts = fullName.split("/");
  const fileName = parts.pop()!;
  let node: FileNode = { name: fileName, type: "file" };
  for (let i = parts.length - 1; i >= 0; i--) {
    node = { name: parts[i], type: "folder", children: [node] };
  }
  return node;
};

// Merges a nested chain (from nestPath) into an existing tree, joining folders that already exist by name.
const mergeIntoTree = (tree: FileNode[], newNode: FileNode): FileNode[] => {
  const idx = tree.findIndex((n) => n.name === newNode.name && n.type === newNode.type);
  if (idx === -1) return [...tree, newNode];
  if (newNode.type === "file") return tree;
  const existing = tree[idx];
  const mergedChildren =
    newNode.children && newNode.children.length ? mergeIntoTree(existing.children || [], newNode.children[0]) : existing.children;
  const next = [...tree];
  next[idx] = { ...existing, children: mergedChildren };
  return next;
};

const Toast = ({ message }: { message: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 20, scale: 0.9 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9 }}
    className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-zinc-800 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3"
  >
    <div className="bg-emerald-500/20 p-1 rounded-full">
      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
    </div>
    <p className="text-sm font-medium">{message}</p>
  </motion.div>
);

const InvariantRow = ({ inv, redTeam }: { inv: RedTeamInvariant; redTeam?: boolean }) => (
  <motion.div
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    className={`px-3 py-2 rounded-lg border text-xs font-mono flex items-start gap-2 ${
      redTeam ? "bg-red-950/30 border-red-900 border-l-2 border-l-red-500" : "bg-zinc-900/60 border-zinc-800"
    }`}
  >
    <span className={`shrink-0 font-bold ${inv.kind === "NEVER" ? "text-red-400" : "text-emerald-400"}`}>{inv.kind}</span>
    <span className="text-zinc-300 flex-1">{inv.text}</span>
    <span className="shrink-0 text-zinc-600">{inv.id}</span>
    {redTeam && (
      <span className="shrink-0 px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 text-[9px] font-bold uppercase tracking-wide">Red Team</span>
    )}
  </motion.div>
);

type Phase = "idle" | "analyzing" | "assembling" | "redteam" | "streaming" | "done" | "error";

const PHASE_LABEL: Record<Phase, string> = {
  idle: "Idle",
  analyzing: "Analyzing",
  assembling: "Assembling",
  redteam: "Red Team",
  streaming: "Streaming",
  done: "Ready",
  error: "Error",
};

// --- Main Component ---

const INITIAL_STATE = () => ({
  step: 0,
  userInput: "",
  techStack: [] as TechItem[],
  fileTree: INITIAL_FILE_TREE,
  answers: [] as { question: string; choice: string }[],
  invariants: [] as Invariant[],
  redTeamInvariants: [] as RedTeamInvariant[],
  toast: null as string | null,
  buildContract: "",
  phase: "idle" as Phase,
  genError: null as string | null,
  agentsMd: "",
  testsFile: "",
});

export default function VaulterStudio() {
  const init = INITIAL_STATE();
  const [step, setStep] = useState(init.step);
  const [userInput, setUserInput] = useState(init.userInput);
  const [techStack, setTechStack] = useState<TechItem[]>(init.techStack);
  const [fileTree, setFileTree] = useState<FileNode[]>(init.fileTree);
  const [answers, setAnswers] = useState(init.answers);
  const [invariants, setInvariants] = useState<Invariant[]>(init.invariants);
  const [redTeamInvariants, setRedTeamInvariants] = useState<RedTeamInvariant[]>(init.redTeamInvariants);
  const [toast, setToast] = useState<string | null>(init.toast);
  const [buildContract, setBuildContract] = useState(init.buildContract);
  const [phase, setPhase] = useState<Phase>(init.phase);
  const [genError, setGenError] = useState<string | null>(init.genError);
  const [agentsMd, setAgentsMd] = useState(init.agentsMd);
  const [testsFile, setTestsFile] = useState(init.testsFile);

  const isGenerating = phase !== "idle" && phase !== "done" && phase !== "error";

  const startOver = () => {
    const s = INITIAL_STATE();
    setStep(s.step);
    setUserInput(s.userInput);
    setTechStack(s.techStack);
    setFileTree(s.fileTree);
    setAnswers(s.answers);
    setInvariants(s.invariants);
    setRedTeamInvariants(s.redTeamInvariants);
    setToast(s.toast);
    setBuildContract(s.buildContract);
    setPhase(s.phase);
    setGenError(s.genError);
    setAgentsMd(s.agentsMd);
    setTestsFile(s.testsFile);
  };

  const handleSelection = (option: Option) => {
    const question = QUESTIONS[step - 1];
    const nextAnswers = [...answers, { question: question.question, choice: option.label }];
    const nextTechStack = option.tech ? [...techStack, option.tech] : techStack;
    const nextFileTree = option.files ? mergeIntoTree(fileTree, nestPath(option.files.name)) : fileTree;
    const nextInvariants = [...invariants];
    for (const inv of option.invariants) {
      if (!nextInvariants.some((i) => i.id === inv.id)) nextInvariants.push(inv);
    }

    setAnswers(nextAnswers);
    setTechStack(nextTechStack);
    setFileTree(nextFileTree);
    setInvariants(nextInvariants);
    setToast(option.toast);
    setTimeout(() => setToast(null), 2500);

    if (step < 5) {
      setStep(step + 1);
    } else {
      setStep(6);
      generateFinalPrompt(nextTechStack, nextAnswers, nextInvariants);
    }
  };

  const generateFinalPrompt = async (
    finalTechStack: TechItem[],
    finalAnswers: { question: string; choice: string }[],
    finalInvariants: Invariant[]
  ) => {
    setPhase("analyzing");
    setGenError(null);
    setBuildContract("");
    setRedTeamInvariants([]);
    setAgentsMd("");
    setTestsFile("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea: userInput,
          techStack: finalTechStack.map((t) => ({ name: t.name, category: t.category, kind: t.kind })),
          answers: finalAnswers,
          invariants: finalInvariants,
        }),
      });

      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null as { error?: string } | null);
        const message = body?.error || `Generation failed (${res.status}).`;
        throw new Error(message);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let lineBuffer = "";
      let inContent = false;
      let acc = "";

      const handleMarker = (line: string) => {
        const spaceIdx = line.indexOf(" ");
        const tag = spaceIdx === -1 ? line : line.slice(0, spaceIdx);
        const payload = spaceIdx === -1 ? "" : line.slice(spaceIdx + 1);
        if (tag === "@@VAULTER@@PHASE") {
          const { phase: p } = JSON.parse(payload);
          setPhase(p.toLowerCase() as Phase);
        } else if (tag === "@@VAULTER@@REDTEAM") {
          const inv = JSON.parse(payload) as RedTeamInvariant;
          setRedTeamInvariants((prev) => [...prev, inv]);
        } else if (tag === "@@VAULTER@@FILE") {
          const { name, content } = JSON.parse(payload);
          if (name === "AGENTS.md") setAgentsMd(content);
          if (name === "tests/acceptance-tests.md") setTestsFile(content);
        } else if (tag === "@@VAULTER@@CONTENT_START") {
          inContent = true;
        } else if (tag === "@@VAULTER@@ERROR") {
          const { message } = JSON.parse(payload);
          throw new Error(message);
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });

        if (inContent) {
          acc += text;
          setBuildContract(acc);
          continue;
        }

        lineBuffer += text;
        let nlIdx: number;
        while (!inContent) {
          nlIdx = lineBuffer.indexOf("\n");
          if (nlIdx === -1) break;
          const line = lineBuffer.slice(0, nlIdx);
          lineBuffer = lineBuffer.slice(nlIdx + 1);
          if (line.startsWith("@@VAULTER@@")) {
            handleMarker(line);
          }
        }
        if (inContent && lineBuffer) {
          acc += lineBuffer;
          setBuildContract(acc);
          lineBuffer = "";
        }
      }
      setPhase("done");
    } catch (err) {
      setGenError((err as Error).message || "Generation failed. Check your connection and try again.");
      setPhase("error");
    }
  };

  const retry = () => {
    generateFinalPrompt(techStack, answers, invariants);
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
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
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto ${phase === "error" ? "bg-red-500/10" : "bg-emerald-500/10"}`}>
                  {phase === "error" ? (
                    <ShieldAlert className="w-10 h-10 text-red-500" />
                  ) : (
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                  )}
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold">
                    {phase === "error" ? "Generation failed." : isGenerating ? `${PHASE_LABEL[phase]}...` : "Architecture Locked."}
                  </h2>
                  <p className="text-zinc-500">
                    {phase === "error"
                      ? genError
                      : isGenerating
                      ? "Two model passes: one writes the spec, a second one red-teams it. Watch the right panel."
                      : "Your Build Contract is ready. Copy it into any AI to start building."}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  {phase === "error" ? (
                    <button
                      onClick={retry}
                      className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Retry
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(buildContract);
                          setToast("Copied to clipboard!");
                          setTimeout(() => setToast(null), 2000);
                        }}
                        disabled={isGenerating || !buildContract}
                        className="px-6 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-40"
                      >
                        <Copy className="w-4 h-4" /> Copy Build Contract
                      </button>
                      <button
                        onClick={() => downloadFile("AGENTS.md", agentsMd)}
                        disabled={isGenerating || !agentsMd}
                        className="px-4 py-4 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-xl font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-40 text-sm"
                      >
                        <Download className="w-4 h-4" /> AGENTS.md
                      </button>
                      <button
                        onClick={() => downloadFile("acceptance-tests.md", testsFile)}
                        disabled={isGenerating || !testsFile}
                        className="px-4 py-4 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-xl font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-40 text-sm"
                      >
                        <Download className="w-4 h-4" /> Test Checklist
                      </button>
                    </>
                  )}
                </div>
                {!isGenerating && (
                  <button
                    onClick={startOver}
                    className="text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-4 mx-auto block"
                  >
                    Start over
                  </button>
                )}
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
              <div
                className={`w-2 h-2 rounded-full ${
                  phase === "redteam" ? "bg-amber-500 animate-pulse" : isGenerating ? "bg-emerald-500 animate-pulse" : step > 0 ? "bg-emerald-500" : "bg-zinc-700"
                }`}
              />
              <span
                className={`text-[10px] font-mono uppercase tracking-widest font-bold ${
                  phase === "redteam" ? "text-amber-400" : "text-zinc-500"
                }`}
              >
                Engine Status: {step === 0 ? "Idle" : PHASE_LABEL[phase]}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-zinc-800" />
            <div className="w-3 h-3 rounded-full bg-zinc-800" />
            <div className="w-3 h-3 rounded-full bg-zinc-800" />
          </div>
        </div>

        {/* Invariants — the hero */}
        <div className="flex flex-col gap-2 max-h-[38%] overflow-y-auto scrollbar-hide">
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Invariants Locked</span>
            <span className="text-[10px] text-zinc-600 font-mono">{invariants.length + redTeamInvariants.length}</span>
          </div>
          <AnimatePresence>
            {invariants.map((inv) => (
              <InvariantRow key={inv.id} inv={inv} />
            ))}
            {redTeamInvariants.map((inv, i) => (
              <InvariantRow key={`rt-${inv.id}-${i}`} inv={inv} redTeam />
            ))}
          </AnimatePresence>
          {invariants.length === 0 && (
            <div className="py-6 border-2 border-dashed border-zinc-900 rounded-2xl flex flex-col items-center justify-center text-zinc-700">
              <ShieldAlert className="w-6 h-6 mb-2" />
              <p className="text-xs font-mono uppercase tracking-widest">Awaiting Interrogation</p>
            </div>
          )}
        </div>

        {/* Selected technologies and safeguards */}
        <div className="flex items-center gap-2 flex-wrap min-h-[28px]">
          <AnimatePresence>
            {techStack.map((tech) => (
              <motion.div
                key={tech.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 flex items-center gap-1.5"
              >
                <span className="text-blue-400">{tech.icon}</span>
                <span className="text-[11px] font-semibold text-zinc-300">{tech.name}</span>
              </motion.div>
            ))}
          </AnimatePresence>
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
            {(agentsMd || testsFile) && (
              <div className="mt-3 pt-3 border-t border-zinc-800 flex flex-col space-y-1">
                {agentsMd && (
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                    <Code2 className="w-3 h-3" />
                    <span>AGENTS.md</span>
                  </div>
                )}
                {testsFile && (
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                    <Code2 className="w-3 h-3" />
                    <span>tests/acceptance-tests.md</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Terminal / Markdown */}
          <div className="flex-1 bg-black rounded-xl border border-zinc-800 overflow-hidden flex flex-col">
            <div className="p-2 border-b border-zinc-900 flex items-center gap-2 px-4 bg-zinc-900/30">
              <Terminal className="w-3 h-3 text-zinc-500" />
              <span className="text-[10px] font-mono text-zinc-500">build-contract.md</span>
            </div>
            <div className="p-6 overflow-y-auto font-mono text-sm scrollbar-hide">
              {step === 0 ? (
                <div className="flex items-center gap-2 text-zinc-600">
                  <span className="animate-pulse">_</span>
                  <span>Waiting for input...</span>
                </div>
              ) : (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{buildContract || `${PHASE_LABEL[phase]}...`}</ReactMarkdown>
                  {isGenerating && phase === "streaming" && <span className="inline-block w-2 h-4 bg-blue-500 animate-pulse ml-1" />}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
