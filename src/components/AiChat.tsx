import { useState, useRef, useEffect } from "react";
import { MessageCircle, ChevronRight, ChevronLeft, Send, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface FlashcardCorrection {
  type: "flashcard";
  question: string;
  answer: string;
}

export interface McCorrection {
  type: "mc";
  question: string;
  options: string[];
  correct_indices: number[];
}

export type CorrectionData = FlashcardCorrection | McCorrection;

interface AiChatProps {
  context?: string;
  hintTrigger?: number;
  onCorrection?: (correction: CorrectionData) => void;
  autoOpen?: boolean;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-assist`;

function parseCorrection(text: string): { cleanText: string; correction: CorrectionData | null } {
  const match = text.match(/\|\|\|CORRECTION\|\|\|([\s\S]*?)\|\|\|END\|\|\|/);
  if (!match) return { cleanText: text, correction: null };
  try {
    const correction = JSON.parse(match[1].trim()) as CorrectionData;
    if (correction.type === "flashcard" && correction.question && correction.answer) {
      return { cleanText: text.replace(match[0], "").trim(), correction };
    }
    if (correction.type === "mc" && correction.question && correction.options && correction.correct_indices) {
      return { cleanText: text.replace(match[0], "").trim(), correction };
    }
  } catch { /* ignore parse errors */ }
  return { cleanText: text, correction: null };
}

export function AiChat({ context, hintTrigger, onCorrection, autoOpen = false }: AiChatProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const correctionAppliedRef = useRef(false);
  const autoOpenedRef = useRef(false);

  // Auto-open chat when autoOpen becomes true (once) if screen is wide enough
  useEffect(() => {
    if (autoOpen && !autoOpenedRef.current && typeof window !== "undefined" && window.innerWidth >= 1024) {
      autoOpenedRef.current = true;
      setOpen(true);
    }
  }, [autoOpen]);

  useEffect(() => {
    if (hintTrigger && hintTrigger > 0 && !open) {
      setHintVisible(true);
      const timer = setTimeout(() => setHintVisible(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [hintTrigger]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: ChatMessage = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    correctionAppliedRef.current = false;

    let assistantSoFar = "";

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: newMessages, context }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Fehler" }));
        setMessages((prev) => [...prev, { role: "assistant", content: err.error || "Ein Fehler ist aufgetreten." }]);
        setLoading(false);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantSoFar += content;
              const { cleanText } = parseCorrection(assistantSoFar);
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: cleanText } : m);
                }
                return [...prev, { role: "assistant", content: cleanText }];
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      // After streaming is done, check for correction
      const { correction } = parseCorrection(assistantSoFar);
      if (correction && onCorrection && !correctionAppliedRef.current) {
        correctionAppliedRef.current = true;
        onCorrection(correction);
      }
    } catch (e) {
      console.error(e);
      setMessages((prev) => [...prev, { role: "assistant", content: "Fehler bei der Verbindung zum KI-Assistenten." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed top-1/2 right-0 -translate-y-1/2 z-50 flex items-center pointer-events-none">
      {/* Collapse/Expand toggle tab */}
      <div className="pointer-events-auto flex items-center">
        <AnimatePresence>
          {hintVisible && !open && (
            <motion.div
              initial={{ opacity: 0, x: 10, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 10, scale: 0.9 }}
              className="bg-card border border-border rounded-xl px-4 py-2 shadow-lg mr-2"
            >
              <span className="text-base font-display font-semibold text-foreground whitespace-nowrap">KI-Chat</span>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => { setOpen(!open); setHintVisible(false); }}
          aria-label={open ? "KI-Chat einklappen" : "KI-Chat öffnen"}
          className={cn(
            "h-16 w-7 flex items-center justify-center bg-primary text-primary-foreground shadow-lg hover:opacity-90 transition-opacity",
            "rounded-l-lg"
          )}
        >
          {open ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Chat panel */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: 40, width: 0 }}
            animate={{ opacity: 1, x: 0, width: "min(24rem, 90vw)" }}
            exit={{ opacity: 0, x: 40, width: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="pointer-events-auto h-[min(36rem,80vh)] bg-card border border-border border-r-0 rounded-l-lg shadow-xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
              <span className="font-display font-semibold text-sm text-card-foreground flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-primary" />
                KI-Lernassistent
              </span>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {messages.length === 0 && (
                <p className="text-sm text-muted-foreground text-center mt-8">
                  Stelle eine Frage zur aktuellen Karteikarte oder MC-Frage.
                </p>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  )}>
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5">
                        <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}
              {loading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-lg px-3 py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
              className="flex items-center gap-2 px-3 py-3 border-t border-border shrink-0"
            >
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Frage stellen…"
                className="flex-1 h-8 text-sm"
                disabled={loading}
              />
              <Button type="submit" size="icon" className="h-8 w-8 shrink-0" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
