import React, { useState } from 'react';
import { Calculator, CheckCircle2, FileText, Headphones, HelpCircle, Shield, X } from 'lucide-react';
import { allbuyApi, formatINR } from '../lib/allbuyApi';

export function SaveMoneyCalculatorModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}): React.ReactElement | null {
  const [monthlySpend, setMonthlySpend] = useState(8000);
  const [avgSavingsPct, setAvgSavingsPct] = useState(14);
  if (!open) return null;

  const monthlySaved = Math.round((monthlySpend * avgSavingsPct) / 100);
  const yearlySaved = monthlySaved * 12;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-lg text-slate-900">
            <Calculator className="w-5 h-5 text-blue-600" />
            <span>ALLBUY Save Money Calculator</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Your Monthly Online Shopping</span>
              <span className="font-mono text-purple-700">{formatINR(monthlySpend)}</span>
            </div>
            <input
              type="range"
              min={1000}
              max={50000}
              step={500}
              value={monthlySpend}
              onChange={(e) => setMonthlySpend(Number(e.target.value))}
              className="w-full accent-purple-700"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Average Multi-Store Price Gap</span>
              <span className="font-mono text-blue-700">{avgSavingsPct}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={avgSavingsPct}
              onChange={(e) => setAvgSavingsPct(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </label>
        </div>

        <div className="rounded-2xl ab-accent-gradient text-white p-5 grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-[11px] text-purple-100">Monthly Savings</div>
            <div className="font-mono font-bold text-xl mt-1 tabular-nums">
              {formatINR(monthlySaved)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-purple-100">Yearly Savings</div>
            <div className="font-mono font-bold text-xl mt-1 tabular-nums">
              {formatINR(yearlySaved)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage(): React.ReactElement {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 space-y-5">
        <div className="flex items-center gap-2 text-purple-700 font-semibold text-sm">
          <Shield className="w-5 h-5" />
          <span>ALLBUY Privacy Policy</span>
        </div>
        <h1 className="font-display font-bold text-3xl text-slate-900">Privacy &amp; Data Protection</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          ALLBUY processes your search queries, uploaded product images, wishlist items, and price
          drop alerts strictly to deliver multi-platform shopping comparisons. Uploaded search
          photos are analyzed immediately and are never sold or shared publicly.
        </p>
      </div>
    </article>
  );
}

export function TermsPage(): React.ReactElement {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 space-y-5">
        <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
          <FileText className="w-5 h-5" />
          <span>ALLBUY Terms &amp; Affiliate Disclosure</span>
        </div>
        <h1 className="font-display font-bold text-3xl text-slate-900">Terms &amp; Transparency</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          ALLBUY displays authorized platform listings and official store links across Amazon,
          Flipkart, Myntra, Ajio, Meesho, Croma, Reliance Digital, and Tata CLiQ. When you click
          eligible affiliate links and purchase on the partner store, ALLBUY may earn an affiliate
          commission at no extra cost to you. Sponsored listings are always clearly labeled.
        </p>
      </div>
    </article>
  );
}

export function SupportTicketPage({
  onOpenChat,
}: {
  onOpenChat: () => void;
}): React.ReactElement {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const faqs = [
    {
      q: 'How does ALLBUY find the lowest price?',
      a: 'Every product compares authorized offers across Amazon, Flipkart, Myntra, Ajio, Meesho, Croma, Reliance Digital, and Tata CLiQ and highlights the cheapest store automatically.',
    },
    {
      q: 'How do Voice and Photo Search work for beginners and seniors?',
      a: 'Tap the Microphone button to speak in Hindi or English, or tap the Camera icon to upload any product photo — ALLBUY identifies the item and opens store comparisons immediately.',
    },
    {
      q: 'How can I avoid suspicious sellers or fake offers?',
      a: 'Open the AI Guide and choose "Safety Check" to verify realistic market pricing, official brand sellers, and warning signs before paying.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <section className="bg-white rounded-3xl border border-slate-200 p-7 space-y-4">
        <h1 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-purple-700" />
          <span>Frequently Asked Questions</span>
        </h1>
        <div className="space-y-3">
          {faqs.map((item, i) => (
            <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <h2 className="font-semibold text-sm text-slate-900">{item.q}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-slate-200 p-7 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-slate-900">Contact Support</h2>
          <button
            type="button"
            onClick={onOpenChat}
            className="h-10 px-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Headphones className="w-4 h-4" />
            <span>Open AI Support</span>
          </button>
        </div>

        {sent ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <p className="font-semibold text-sm text-emerald-900">Support Request Submitted</p>
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await allbuyApi.submitSupportTicket({ name, email, message });
              setSent(true);
              setMessage('');
            }}
            className="space-y-3"
          >
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help you today?"
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="h-11 px-6 rounded-xl ab-accent-gradient text-white text-sm font-semibold"
            >
              Send Message
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
