'use client';

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  KeyboardEvent,
  ChangeEvent,
} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// ─── CodeBlock Component ──────────────────────────────────────────────────────
// Rendered whenever the AI response contains a fenced code block (``` ... ```)

function CodeBlock({
  children,
  language,
}: {
  children: string;
  language: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(children).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, [children]);

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-indigo-500/30 shadow-lg shadow-indigo-900/20">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-indigo-500/30">
        <span className="text-xs font-mono font-semibold text-indigo-400 uppercase tracking-wider">
          {language || 'text'}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95 shadow-sm
            bg-indigo-600 hover:bg-indigo-500 text-white"
          aria-label="Copy code to clipboard"
        >
          {copied ? (
            <>
              <CheckIcon />
              Copied!
            </>
          ) : (
            <>
              <ClipboardIcon />
              Copy to Clipboard
            </>
          )}
        </button>
      </div>

      {/* Code body */}
      <pre className="p-4 overflow-x-auto bg-gray-950 text-sm text-gray-100 leading-relaxed font-mono whitespace-pre-wrap break-words">
        <code>{children}</code>
      </pre>
    </div>
  );
}

// ─── Helper: detect & extract the master prompt text block ─────────────────────

function extractMasterPrompt(content: string): string | null {
  const match = content.match(/```text\n([\s\S]*?)```/);
  return match ? match[1].trim() : null;
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({
  message,
  onImprove,
  isImproving,
}: {
  message: Message;
  onImprove?: (promptText: string) => void;
  isImproving?: boolean;
}) {
  const isUser = message.role === 'user';
  const masterPrompt = !isUser ? extractMasterPrompt(message.content) : null;

  return (
    <>
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-5`}>
      {/* Assistant avatar */}
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mr-3 mt-1 shadow-md shadow-indigo-900/40 text-base select-none">
          🤖
        </div>
      )}

      {/* Bubble */}
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-md text-sm leading-relaxed ${
          isUser
            ? 'bg-indigo-600 text-white rounded-tr-sm shadow-indigo-900/40'
            : 'bg-gray-800 text-gray-100 rounded-tl-sm border border-gray-700/60'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <AssistantMarkdown content={message.content} />
        )}
      </div>

      {/* User avatar */}
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center ml-3 mt-1 shadow-md text-base select-none">
          👤
        </div>
      )}
    </div>

    {/* ── Analyze & Improve button ── */}
    {masterPrompt && (
      <div className="ml-11 mt-2 mb-1">
        <button
          onClick={() => onImprove?.(masterPrompt)}
          disabled={isImproving}
          className="group flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 active:scale-95
            bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500
            disabled:from-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed
            text-white shadow-lg shadow-indigo-900/30 disabled:shadow-none border border-violet-500/30 disabled:border-gray-600/30"
          aria-label="Analyze and improve this master prompt using AI"
        >
          {isImproving ? (
            <>
              <span className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Analyzing…
            </>
          ) : (
            <>
              <SparklesIcon />
              Analyze &amp; Improve with AI
            </>
          )}
        </button>
        {!isImproving && (
          <p className="mt-1.5 text-[10px] text-gray-600 ml-0.5">
            Audits your prompt against 8 quality dimensions and rewrites it using the best prompting framework
          </p>
        )}
      </div>
    )}
    </>
  );
}

// ─── Assistant Markdown Renderer ──────────────────────────────────────────────
// Renders AI responses as formatted markdown. Fenced code blocks get a
// copy-to-clipboard button via the custom <CodeBlock> component.

function AssistantMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Make <pre> transparent so our CodeBlock controls its own layout
        pre({ children }) {
          return <>{children}</>;
        },
        code({ className, children }) {
          // Fenced code blocks always have a `language-*` className
          if (className?.startsWith('language-')) {
            const lang = className.replace('language-', '');
            return (
              <CodeBlock language={lang}>
                {String(children).replace(/\n$/, '')}
              </CodeBlock>
            );
          }
          // Inline code
          return (
            <code className="bg-gray-700 text-indigo-300 px-1.5 py-0.5 rounded text-xs font-mono">
              {children}
            </code>
          );
        },
        // Paragraph spacing
        p({ children }) {
          return <p className="mb-2 last:mb-0">{children}</p>;
        },
        // Lists
        ul({ children }) {
          return <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>;
        },
        ol({ children }) {
          return (
            <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>
          );
        },
        li({ children }) {
          return <li className="text-gray-200">{children}</li>;
        },
        // Strong / em
        strong({ children }) {
          return (
            <strong className="font-semibold text-indigo-300">{children}</strong>
          );
        },
        em({ children }) {
          return <em className="italic text-gray-300">{children}</em>;
        },
        // Headings
        h1({ children }) {
          return (
            <h1 className="text-lg font-bold text-white mb-2 mt-1">{children}</h1>
          );
        },
        h2({ children }) {
          return (
            <h2 className="text-base font-semibold text-white mb-1.5 mt-1">
              {children}
            </h2>
          );
        },
        h3({ children }) {
          return (
            <h3 className="text-sm font-semibold text-gray-200 mb-1">{children}</h3>
          );
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

// ─── Typing / Processing Indicator ───────────────────────────────────────────

function TypingIndicator({ label }: { label?: string }) {
  return (
    <div className="flex justify-start mb-5">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mr-3 mt-1 shadow-md shadow-indigo-900/40 text-base select-none">
        🤖
      </div>
      <div className="bg-gray-800 border border-gray-700/60 rounded-2xl rounded-tl-sm px-5 py-4 shadow-md flex items-center gap-2.5">
        <div className="flex items-center gap-1.5">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
        {label && (
          <span className="text-xs text-gray-400 font-medium">{label}</span>
        )}
      </div>
    </div>
  );
}

// ─── Types & Constants ────────────────────────────────────────────────────────

type View = 'chat' | 'library' | 'workspace' | 'builder';

// Nav icons defined here (above NAV_ITEMS) to avoid forward-reference issues
function NavChatIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path fillRule="evenodd" d="M4.848 2.771A49.144 49.144 0 0112 2.25c2.43 0 4.817.178 7.152.52 1.978.292 3.348 2.024 3.348 3.97v6.02c0 1.946-1.37 3.678-3.348 3.97a48.901 48.901 0 01-3.476.383.39.39 0 00-.297.17l-2.755 4.133a.75.75 0 01-1.248 0l-2.755-4.133a.39.39 0 00-.297-.17 48.9 48.9 0 01-3.476-.384c-1.978-.29-3.348-2.024-3.348-3.97V6.741c0-1.946 1.37-3.68 3.348-3.97z" clipRule="evenodd" />
    </svg>
  );
}
function NavLibraryIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path d="M11.25 4.533A9.707 9.707 0 006 3a9.735 9.735 0 00-3.25.555.75.75 0 00-.5.707v14.25a.75.75 0 001 .707A8.237 8.237 0 016 18.75c1.995 0 3.823.707 5.25 1.886V4.533zM12.75 20.636A8.214 8.214 0 0118 18.75c.966 0 1.89.166 2.75.47a.75.75 0 001-.708V4.262a.75.75 0 00-.5-.707A9.735 9.735 0 0018 3a9.707 9.707 0 00-5.25 1.533v16.103z" />
    </svg>
  );
}
function NavWorkspaceIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path fillRule="evenodd" d="M3 6a3 3 0 013-3h2.25a3 3 0 013 3v2.25a3 3 0 01-3 3H6a3 3 0 01-3-3V6zm9.75 0a3 3 0 013-3H18a3 3 0 013 3v2.25a3 3 0 01-3 3h-2.25a3 3 0 01-3-3V6zM3 15.75a3 3 0 013-3h2.25a3 3 0 013 3V18a3 3 0 01-3 3H6a3 3 0 01-3-3v-2.25zm9.75 0a3 3 0 013-3H18a3 3 0 013 3V18a3 3 0 01-3 3h-2.25a3 3 0 01-3-3v-2.25z" clipRule="evenodd" />
    </svg>
  );
}
function NavBuilderIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path fillRule="evenodd" d="M12 6.75a5.25 5.25 0 016.775-5.025.75.75 0 01.313 1.248l-3.32 3.319c.063.475.276.934.641 1.299.365.365.824.578 1.3.641l3.318-3.319a.75.75 0 011.248.313 5.25 5.25 0 01-5.472 6.756c-1.018-.086-1.87.1-2.309.634L7.344 21.3A3.298 3.298 0 112.7 16.657l8.684-7.151c.533-.44.72-1.291.634-2.309A5.342 5.342 0 0112 6.75zM4.117 19.125a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75h-.008a.75.75 0 01-.75-.75v-.008z" clipRule="evenodd" />
    </svg>
  );
}

const SUGGESTIONS = [
  'Write a blog post about the future of remote work',
  'Build a REST API in Node.js with authentication',
  'Create a Facebook ad campaign for my fitness app',
  'Explain machine learning to 10-year-olds',
  'Design a weekly meal plan for weight loss',
  'Generate a SQL query to analyze sales trends',
];

const NAV_ITEMS: { id: View; label: string; icon: React.ReactNode }[] = [
  { id: 'chat', label: 'Chat', icon: <NavChatIcon /> },
  { id: 'library', label: 'Library', icon: <NavLibraryIcon /> },
  { id: 'workspace', label: 'Workspace', icon: <NavWorkspaceIcon /> },
  { id: 'builder', label: 'Builder', icon: <NavBuilderIcon /> },
];

// ─── Coming Soon placeholder ──────────────────────────────────────────────────

function ComingSoonView({ view }: { view: View }) {
  const meta: Record<View, { emoji: string; title: string; desc: string }> = {
    chat: { emoji: '💬', title: 'Chat', desc: '' },
    library: {
      emoji: '📚',
      title: 'Prompt Discovery Library',
      desc: 'Browse and save masterfully crafted prompt templates for every domain.',
    },
    workspace: {
      emoji: '🗂️',
      title: 'Your Workspace',
      desc: 'Organise, version, and manage all your saved prompts in one place.',
    },
    builder: {
      emoji: '🔧',
      title: 'Prompt Builder',
      desc: 'Fine-tune variables, model parameters, and deploy prompts directly to the API.',
    },
  };

  const { emoji, title, desc } = meta[view];

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center px-6">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/15 to-purple-600/15 border border-indigo-500/20 flex items-center justify-center text-4xl shadow-2xl shadow-indigo-900/20">
        {emoji}
      </div>
      <div>
        <h2 className="text-xl font-bold text-white mb-2">{title}</h2>
        <p className="text-gray-400 text-sm max-w-sm leading-relaxed">{desc}</p>
      </div>
      <span className="text-xs font-semibold uppercase tracking-widest text-indigo-400 border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 rounded-full">
        Coming Soon
      </span>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [activeView, setActiveView] = useState<View>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto-resize textarea
  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, []);

  const handleInput = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    resizeTextarea();
  };

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    const userMessage: Message = { role: 'user', content: trimmed };
    const updatedMessages: Message[] = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? 'Request failed');
      }

      setMessages([...updatedMessages, { role: 'assistant', content: data.reply }]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
      setMessages(messages);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, messages]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (text: string) => {
    setInput(text);
    setActiveView('chat');
    textareaRef.current?.focus();
  };

  const handleNewPrompt = () => {
    setMessages([]);
    setInput('');
    setError(null);
    setActiveView('chat');
  };

  const handleImprove = useCallback(async (promptText: string) => {
    if (isImproving || isLoading) return;
    setError(null);
    setIsImproving(true);
    try {
      const res = await fetch('/api/improve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Improvement failed');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply },
      ]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Improvement failed. Please try again.';
      setError(msg);
    } finally {
      setIsImproving(false);
    }
  }, [isImproving, isLoading]);

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">

      {/* ════════════════════════════════════════════════════════
          LEFT SIDEBAR
      ════════════════════════════════════════════════════════ */}
      <aside className="w-[210px] flex-shrink-0 bg-[#0d0d1c] border-r border-gray-800/50 flex flex-col">

        {/* Logo */}
        <div className="px-4 pt-5 pb-4 border-b border-gray-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-900/50 text-base select-none">
              🤖
            </div>
            <span className="font-bold text-[13px] text-white tracking-tight">
              Prompt Buddy
            </span>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon }) => (
            <button
              key={id}
              onClick={() => setActiveView(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 text-left ${
                activeView === id
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/25 shadow-sm'
                  : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800/50 border border-transparent'
              }`}
            >
              <span className={activeView === id ? 'text-indigo-400' : 'text-gray-500'}>
                {icon}
              </span>
              {label}
            </button>
          ))}
        </nav>

        {/* New Prompt button */}
        <div className="px-3 pb-3">
          <button
            onClick={handleNewPrompt}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-[13px] font-semibold transition-all duration-150 shadow-lg shadow-indigo-900/40"
          >
            <PlusIcon />
            New Prompt
          </button>
        </div>

        {/* Bottom links */}
        <div className="px-3 pb-4 pt-2 border-t border-gray-800/50 space-y-0.5">
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-gray-400 hover:text-gray-100 hover:bg-gray-800/50 transition-colors duration-150 border border-transparent">
            <HelpIcon />
            Help
          </button>
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-gray-400 hover:text-gray-100 hover:bg-gray-800/50 transition-colors duration-150 border border-transparent">
            <SignOutIcon />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ════════════════════════════════════════════════════════
          MAIN COLUMN
      ════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Top Bar ──────────────────────────────────────────── */}
        <header className="flex-shrink-0 h-[52px] border-b border-gray-800/50 bg-gray-900/60 backdrop-blur-sm px-4 flex items-center gap-3">

          {/* Tab pills mirroring sidebar (visual breadcrumb) */}
          <div className="flex items-center gap-0.5">
            {NAV_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setActiveView(id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
                  activeView === id
                    ? 'text-white bg-gray-800'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {/* Search bar */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-800/70 border border-gray-700/50 hover:border-gray-600/60 text-gray-500 transition-colors duration-150 cursor-text min-w-[150px]">
            <SearchIcon />
            <span className="text-xs hidden sm:block">Search prompts…</span>
          </div>

          {/* Avatar */}
          <div
            className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-bold text-white cursor-pointer shadow-md shadow-indigo-900/50 select-none"
            title="Your account"
          >
            PB
          </div>

          {/* Settings gear */}
          <button
            className="text-gray-400 hover:text-white transition-colors duration-150 p-1 rounded-lg hover:bg-gray-800/60"
            aria-label="Settings"
          >
            <GearIcon />
          </button>
        </header>

        {/* ── Page Content ─────────────────────────────────────── */}
        {activeView !== 'chat' ? (
          <ComingSoonView view={activeView} />
        ) : (
          <>
            {/* Message History */}
            <main className="flex-1 overflow-y-auto px-4 py-6">
              {messages.length === 0 ? (
                /* Welcome / empty state */
                <div className="flex flex-col items-center justify-center min-h-full text-center gap-6 py-12 px-4">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-indigo-500/30 flex items-center justify-center text-4xl shadow-2xl shadow-indigo-900/30">
                    ✨
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-2">
                      Welcome to Prompt Buddy!
                    </h2>
                    <p className="text-gray-400 text-sm max-w-md mx-auto leading-relaxed">
                      Tell me what you&apos;d like an AI to help with. I&apos;ll
                      analyse your request, spot exactly what&apos;s missing, and ask
                      2–3 targeted questions — then craft a powerful, structured master
                      prompt tailored to your situation.
                    </p>
                  </div>

                  {/* Suggestion chips */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-w-2xl w-full mt-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSuggestion(s)}
                        className="text-left px-4 py-3 rounded-xl border border-gray-700 hover:border-indigo-500/70 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white text-xs transition-all duration-200 leading-relaxed"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                /* Conversation */
                <div className="max-w-3xl mx-auto">
                  {messages.map((msg, i) => (
                    <MessageBubble
                      key={i}
                      message={msg}
                      onImprove={handleImprove}
                      isImproving={isImproving}
                    />
                  ))}

                  {isLoading && <TypingIndicator label="Thinking…" />}
                  {isImproving && (
                    <TypingIndicator label="Auditing & rewriting your prompt…" />
                  )}

                  {error && (
                    <div className="flex justify-center my-4">
                      <div className="bg-red-900/40 border border-red-700/60 text-red-300 text-xs px-4 py-2.5 rounded-xl max-w-md text-center">
                        ⚠️ {error}
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </main>

            {/* Input Bar */}
            <footer className="flex-shrink-0 border-t border-gray-800/50 bg-gray-900/60 backdrop-blur-sm px-4 pt-3 pb-4">
              <div className="max-w-3xl mx-auto flex items-end gap-3">
                <div className="flex-1 bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/30 transition-all duration-200">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe what you want an AI to help with…"
                    rows={1}
                    disabled={isLoading}
                    className="w-full bg-transparent text-white placeholder-gray-500 px-4 py-3 text-sm resize-none focus:outline-none leading-relaxed disabled:opacity-50"
                    style={{ maxHeight: '160px' }}
                    aria-label="Message input"
                  />
                </div>

                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading || isImproving}
                  className="flex-shrink-0 w-11 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:cursor-not-allowed flex items-center justify-center text-white transition-all duration-200 active:scale-95 shadow-lg shadow-indigo-900/40 disabled:shadow-none"
                  aria-label="Send message"
                >
                  <SendIcon />
                </button>
              </div>

              <p className="text-center text-xs text-gray-600 mt-2 select-none">
                <kbd className="bg-gray-800 text-gray-500 border border-gray-700 px-1.5 py-0.5 rounded text-[10px]">
                  Enter
                </kbd>{' '}
                to send ·{' '}
                <kbd className="bg-gray-800 text-gray-500 border border-gray-700 px-1.5 py-0.5 rounded text-[10px]">
                  Shift + Enter
                </kbd>{' '}
                for new line
              </p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────

function SendIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
      <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
      <path fillRule="evenodd" d="M10.5 3A1.501 1.501 0 009 4.5h6A1.5 1.5 0 0013.5 3h-3zm-2.693.178A3 3 0 0110.5 1.5h3a3 3 0 012.694 1.678c.497.042.992.092 1.486.15 1.497.173 2.57 1.46 2.57 2.929V19.5a3 3 0 01-3 3H6.75a3 3 0 01-3-3V6.257c0-1.47 1.073-2.756 2.57-2.93.493-.057.989-.107 1.487-.149z" clipRule="evenodd" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
      <path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
      <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm11.378-3.917c-.89-.777-2.366-.777-3.255 0a.75.75 0 01-.988-1.129c1.454-1.272 3.776-1.272 5.23 0 1.513 1.324 1.513 3.518 0 4.842a3.75 3.75 0 01-.837.552c-.676.328-1.028.774-1.028 1.152v.75a.75.75 0 01-1.5 0v-.75c0-1.279 1.06-2.107 1.875-2.502.182-.088.351-.199.503-.331.83-.727.83-1.857 0-2.584zM12 18a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path fillRule="evenodd" d="M7.5 3.75A1.5 1.5 0 006 5.25v13.5a1.5 1.5 0 001.5 1.5h6a1.5 1.5 0 001.5-1.5V15a.75.75 0 011.5 0v3.75a3 3 0 01-3 3h-6a3 3 0 01-3-3V5.25a3 3 0 013-3h6a3 3 0 013 3V9A.75.75 0 0115 9V5.25a1.5 1.5 0 00-1.5-1.5h-6zm10.72 4.72a.75.75 0 011.06 0l3 3a.75.75 0 010 1.06l-3 3a.75.75 0 11-1.06-1.06l1.72-1.72H9a.75.75 0 010-1.5h10.94l-1.72-1.72a.75.75 0 010-1.06z" clipRule="evenodd" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
      <path fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 100 13.5 6.75 6.75 0 000-13.5zM2.25 10.5a8.25 8.25 0 1114.59 5.28l4.69 4.69a.75.75 0 11-1.06 1.06l-4.69-4.69A8.25 8.25 0 012.25 10.5z" clipRule="evenodd" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4.5 h-4.5" aria-hidden="true">
      <path fillRule="evenodd" d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567L9.05 4.889c-.02.12-.115.26-.297.348a7.493 7.493 0 00-.986.57c-.166.115-.334.126-.45.083L6.3 5.508a1.875 1.875 0 00-2.282.819l-.922 1.597a1.875 1.875 0 00.432 2.385l.84.692c.095.078.17.229.154.43a7.598 7.598 0 000 1.139c.015.2-.059.352-.153.43l-.841.692a1.875 1.875 0 00-.432 2.385l.922 1.597a1.875 1.875 0 002.282.818l1.019-.382c.115-.043.283-.031.45.082.312.214.641.405.985.57.182.088.277.228.297.35l.178 1.071c.151.904.933 1.567 1.85 1.567h1.844c.916 0 1.699-.663 1.85-1.567l.178-1.072c.02-.12.114-.26.297-.349.344-.165.673-.356.985-.57.167-.114.335-.125.45-.082l1.02.382a1.875 1.875 0 002.28-.819l.923-1.597a1.875 1.875 0 00-.432-2.385l-.84-.692c-.095-.078-.17-.229-.154-.43a7.614 7.614 0 000-1.139c-.016-.2.059-.352.153-.43l.84-.692c.708-.582.891-1.59.433-2.385l-.922-1.597a1.875 1.875 0 00-2.282-.818l-1.02.382c-.114.043-.282.031-.449-.083a7.49 7.49 0 00-.985-.57c-.183-.087-.277-.227-.297-.348l-.179-1.072a1.875 1.875 0 00-1.85-1.567h-1.843zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" clipRule="evenodd" />
    </svg>
  );
}

function SparklesIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true">
      <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813A3.75 3.75 0 007.466 7.89l.813-2.846A.75.75 0 019 4.5zM18 1.5a.75.75 0 01.728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 010 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 01-1.456 0l-.258-1.036a2.625 2.625 0 00-1.91-1.91l-1.036-.258a.75.75 0 010-1.456l1.036-.258a2.625 2.625 0 001.91-1.91l.258-1.036A.75.75 0 0118 1.5zM16.5 15a.75.75 0 01.712.513l.394 1.183c.15.447.5.799.948.948l1.183.395a.75.75 0 010 1.422l-1.183.395c-.447.15-.799.5-.948.948l-.395 1.183a.75.75 0 01-1.422 0l-.395-1.183a1.5 1.5 0 00-.948-.948l-1.183-.395a.75.75 0 010-1.422l1.183-.395c.447-.15.799-.5.948-.948l.395-1.183A.75.75 0 0116.5 15z" clipRule="evenodd" />
    </svg>
  );
}
