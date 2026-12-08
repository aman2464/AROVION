import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { MOTIVATIONAL_QUOTES } from "../data/appData";

export default function StartPage({ onStart }) {
  const [quote] = useState(
    () => MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)]
  );

  return (
    <div className="min-h-screen bg-[#04091a] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient Background Glow */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-lg w-full text-center relative z-10 flex flex-col items-center">
        {/* AROVION Logo */}
        <div className="w-52 h-52 sm:w-64 sm:h-64 mb-4 rounded-3xl overflow-hidden shadow-2xl shadow-emerald-950/60 border border-amber-500/20 bg-[#04091a]">
          <img
            src="/logo.png"
            alt="AROVION Health & Wellness"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Motivational Quote Card */}
        <div className="bg-slate-900/70 backdrop-blur-md border border-slate-800 rounded-2xl p-6 mb-8 w-full shadow-xl">
          <div className="flex items-center justify-center gap-2 text-amber-400 text-xs uppercase tracking-widest mb-3 font-semibold">
            <Sparkles className="w-4 h-4" />
            Daily Inspiration
          </div>
          <p className="text-lg sm:text-xl text-slate-100 font-medium leading-relaxed italic">
            "{quote.text}"
          </p>
          <p className="text-sm text-emerald-400 mt-3 font-medium">
            — {quote.author}
          </p>
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
          className="group w-full sm:w-auto px-10 py-4 rounded-full bg-gradient-to-r from-amber-500 via-yellow-500 to-emerald-500 text-slate-950 font-bold text-lg shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 cursor-pointer"
        >
          Start Your Journey
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>

        <p className="text-xs text-slate-500 mt-6">
          Personalized Diet Plans • Household Recipes • Daily Workouts
        </p>
      </div>
    </div>
  );
}