import React, { useState } from 'react';
import {
  Headphones,
  Scale,
  Send,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  allbuyApi,
  type AllbuyProduct,
  type AppLang,
  formatINR,
} from '../lib/allbuyApi';

interface ChatTurn {
  role: 'user' | 'model';
  content: string;
  safetyVerdict?: string;
  recommendedIds?: number[];
  followUps?: string[];
}

export function AiShoppingWidget({
  open,
  initialMode = 'assistant',
  lang,
  onClose,
  products,
  onSelectProduct,
  onAddToBag,
}: {
  open: boolean;
  initialMode?: 'assistant' | 'compare' | 'safety' | 'support';
  lang: AppLang;
  onClose: () => void;
  products: AllbuyProduct[];
  onSelectProduct: (p: AllbuyProduct) => void;
  onAddToBag: (p: AllbuyProduct) => void;
}): React.ReactElement | null {
  const [mode, setMode] = useState<'assistant' | 'compare' | 'safety' | 'support'>(initialMode);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'model',
      content:
        lang === 'hi'
          ? 'नमस्ते! मैं ALLBUY AI असिस्टेंट हूँ। बजट के अनुसार प्रोडक्ट चुनें, दो प्रोडक्ट्स की तुलना करें, या किसी संदिग्ध ऑफर की जांच करें।'
          : 'Hello! I am ALLBUY AI Assistant. Ask me to find products by budget, compare two items, explain specs simply, or check if an offer/seller looks genuine.',
      followUps:
        lang === 'hi'
          ? ['₹1,500 में बेस्ट स्टूडेंट प्रोडक्ट्स', 'iPhone 15 और Sony XM5 की तुलना']
          : ['Best student picks under ₹1,500', 'Compare Sony XM5 vs MacBook Air'],
    },
  ]);

  if (!open) return null;

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    setInput('');
    setError('');
    const nextTurns: ChatTurn[] = [...turns, { role: 'user', content: query }];
    setTurns(nextTurns);
    setLoading(true);

    try {
      const res = await allbuyApi.askAssistant({
        query,
        mode,
        language: lang,
        history: nextTurns.map((t) => ({ role: t.role, content: t.content })),
      });
      setTurns((prev) => [
        ...prev,
        {
          role: 'model',
          content: res.reply,
          safetyVerdict: res.safetyVerdict,
          recommendedIds: res.recommendedProductIds,
          followUps: res.suggestedFollowUps,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach ALLBUY AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full sm:max-w-xl sm:rounded-2xl h-[86vh] sm:h-[640px] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 ab-accent-gradient text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5" />
            <div>
              <h2 className="font-display font-bold text-base leading-tight">
                ALLBUY AI Shopping Assistant
              </h2>
              <p className="text-[11px] text-purple-100">
                Budget advice · Spec explainer · Seller safety check ({lang === 'hi' ? 'हिन्दी' : 'English'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Assistant"
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 grid grid-cols-4 gap-1.5">
          {[
            { id: 'assistant', label: 'Advisor', icon: Sparkles },
            { id: 'compare', label: 'Compare', icon: Scale },
            { id: 'safety', label: 'Safety Check', icon: ShieldAlert },
            { id: 'support', label: 'Support', icon: Headphones },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as typeof mode)}
                className={`py-2 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors ${
                  mode === tab.id
                    ? 'bg-white text-purple-700 border border-purple-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {turns.map((turn, idx) => {
            const matched = (turn.recommendedIds || [])
              .map((id) => products.find((p) => p.id === id))
              .filter((p): p is AllbuyProduct => Boolean(p));

            return (
              <div
                key={idx}
                className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  <p>{turn.content}</p>
                  {turn.role === 'model' && (
                    <button
                      type="button"
                      onClick={() => speakText(turn.content)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:underline"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Read Aloud</span>
                    </button>
                  )}
                </div>

                {turn.safetyVerdict && (
                  <div className="mt-2 max-w-[88%] rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                    <strong>Seller &amp; Deal Safety:</strong> {turn.safetyVerdict}
                  </div>
                )}

                {matched.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    {matched.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-white"
                      >
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-slate-50 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(p);
                            }}
                            className="text-xs font-semibold text-slate-900 hover:text-purple-700 text-left line-clamp-1 block"
                          >
                            {p.title}
                          </button>
                          <div className="text-xs font-mono font-bold text-blue-700 tabular-nums">
                            {formatINR(p.lowestPrice)} on {p.cheapestStore}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddToBag(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 px-2.5 py-1.5 text-xs font-semibold shrink-0"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {turn.followUps && turn.followUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {turn.followUps.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="text-xs px-3 py-1 rounded-lg border border-purple-200 bg-purple-50/70 hover:bg-purple-100 text-purple-800 font-medium"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="text-xs text-slate-500 animate-pulse">
              ALLBUY AI is checking authorized stores...
            </div>
          )}

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'safety'
                ? 'Paste suspicious offer price or seller name to verify...'
                : mode === 'compare'
                  ? 'Ask to compare any 2 products...'
                  : lang === 'hi'
                    ? 'अपना बजट या सवाल लिखें...'
                    : 'Ask budget advice, specs, or product recommendations...'
            }
            className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-purple-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="h-11 w-11 rounded-xl ab-accent-gradient text-white flex items-center justify-center disabled:opacity-45 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
