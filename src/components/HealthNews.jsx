import { useState, useEffect, useCallback } from "react";
import {
  Newspaper,
  ExternalLink,
  RefreshCw,
  Search,
  Clock,
  Sparkles,
} from "lucide-react";

const NEWS_CATEGORIES = [
  "All",
  "Nutrition & Diet",
  "Fitness & Recovery",
  "Mental Wellness",
  "Medical Science",
];

const FALLBACK_ARTICLES = [
  {
    id: "f1",
    title: "How Daily Protein Timing Supports Lean Muscle & Metabolic Health",
    summary:
      "Distributing 20–35g of quality protein across breakfast, lunch, and dinner improves muscle protein synthesis and reduces late-night cravings.",
    category: "Nutrition & Diet",
    source: "WHO & Nutrition Journal",
    date: "Updated Today",
    link: "https://www.who.int/news-room/fact-sheets/detail/healthy-diet",
  },
  {
    id: "f2",
    title: "Why Walking 10 Minutes After Meals Lowers Blood Sugar Spikes",
    summary:
      "Light post-meal movement helps skeletal muscles absorb glucose immediately, supporting steadier energy and better fat metabolism.",
    category: "Fitness & Recovery",
    source: "Sports Medicine Digest",
    date: "Updated Today",
    link: "https://www.who.int/news-room/fact-sheets/detail/physical-activity",
  },
  {
    id: "f3",
    title: "Hydration & Cognitive Focus: Even 2% Dehydration Slows Recovery",
    summary:
      "Maintaining steady water intake throughout the day supports joint lubrication, thermoregulation during workouts, and mental clarity.",
    category: "Nutrition & Diet",
    source: "Harvard Health",
    date: "Featured Guide",
    link: "https://www.health.harvard.edu/staying-healthy/how-much-water-should-you-drink",
  },
  {
    id: "f4",
    title: "Deep Sleep & Posture: The Hidden Drivers of Strength and Growth",
    summary:
      "Growth hormone release peaks during deep slow-wave sleep, making 7–9 hours of consistent rest essential for tissue repair and posture.",
    category: "Mental Wellness",
    source: "Sleep Foundation",
    date: "Featured Guide",
    link: "https://www.sleepfoundation.org/physical-health/diet-exercise-sleep",
  },
  {
    id: "f5",
    title: "Whole Spices, Fiber & Gut Microbiome Diversity",
    summary:
      "Traditional kitchen staples like turmeric, ginger, lentils, and fermented curd nourish beneficial gut bacteria linked to stronger immunity.",
    category: "Medical Science",
    source: "NIH Health News",
    date: "Featured Guide",
    link: "https://newsinhealth.nih.gov/",
  },
  {
    id: "f6",
    title: "Box Breathing & Ambient Soundscapes Reduce Resting Cortisol",
    summary:
      "Slow paced breathing paired with low-tempo ambient audio activates the parasympathetic nervous system in under five minutes.",
    category: "Mental Wellness",
    source: "Mind & Body Review",
    date: "Featured Guide",
    link: "https://www.health.harvard.edu/mind-and-mood/relaxation-techniques-breath-control-helps-quell-errant-stress-response",
  },
];

function classifyArticle(text) {
  const lower = text.toLowerCase();
  if (
    lower.includes("diet") ||
    lower.includes("food") ||
    lower.includes("protein") ||
    lower.includes("sugar") ||
    lower.includes("vitamin") ||
    lower.includes("eat")
  ) {
    return "Nutrition & Diet";
  }
  if (
    lower.includes("exercise") ||
    lower.includes("workout") ||
    lower.includes("muscle") ||
    lower.includes("walk") ||
    lower.includes("fitness") ||
    lower.includes("run")
  ) {
    return "Fitness & Recovery";
  }
  if (
    lower.includes("sleep") ||
    lower.includes("stress") ||
    lower.includes("mental") ||
    lower.includes("brain") ||
    lower.includes("anxiety")
  ) {
    return "Mental Wellness";
  }
  return "Medical Science";
}

function stripHtml(html = "") {
  return html.replace(/<[^>]*>?/gm, "").replace(/\s+/g, " ").trim();
}

export default function HealthNews({ theme }) {
  const [articles, setArticles] = useState(FALLBACK_ARTICLES);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [selectedCat, setSelectedCat] = useState("All");
  const [query, setQuery] = useState("");

  const fetchLiveNews = useCallback(async () => {
    setLoading(true);
    try {
      const rssUrl = encodeURIComponent(
        "https://feeds.bbci.co.uk/news/health/rss.xml"
      );
      const res = await fetch(
        `https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`
      );
      if (!res.ok) throw new Error("Feed unavailable");
      const data = await res.json();

      if (data.status === "ok" && Array.isArray(data.items) && data.items.length > 0) {
        const liveItems = data.items.slice(0, 12).map((item, idx) => {
          const cleanDesc = stripHtml(item.description || item.content || "");
          return {
            id: item.guid || `live-${idx}`,
            title: item.title,
            summary:
              cleanDesc.length > 165 ? cleanDesc.slice(0, 165) + "..." : cleanDesc,
            category: classifyArticle(`${item.title} ${cleanDesc}`),
            source: "BBC Health Live",
            date: item.pubDate
              ? new Date(item.pubDate).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })
              : "Live",
            image: item.thumbnail || item.enclosure?.link || null,
            link: item.link,
          };
        });
        setArticles([...liveItems, ...FALLBACK_ARTICLES]);
        setIsLive(true);
      } else {
        setArticles(FALLBACK_ARTICLES);
        setIsLive(false);
      }
    } catch {
      setArticles(FALLBACK_ARTICLES);
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      if (!isMounted) return;
      await fetchLiveNews();
    };
    init();
    return () => {
      isMounted = false;
    };
  }, [fetchLiveNews]);

  const filtered = articles.filter((a) => {
    const matchCat = selectedCat === "All" || a.category === selectedCat;
    const matchSearch =
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.summary.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className={`rounded-3xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.cardBg}`}
      >
        <div>
          <span
            className={`text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 ${theme.secondaryText}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isLive ? "Live Global Health Feed" : "Curated Wellness Briefings"}
          </span>
          <h2
            className={`text-2xl font-bold mt-1 flex items-center gap-2 ${theme.textPrimary}`}
          >
            <Newspaper className={`w-6 h-6 ${theme.accentText}`} />
            Latest Health & Fitness News
          </h2>
          <p className={`text-sm mt-1 ${theme.textSecondary}`}>
            Stay informed on nutrition research, fitness breakthroughs, and daily wellness science.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchLiveNews}
          disabled={loading}
          className={`px-4 py-2.5 rounded-xl bg-gradient-to-r ${theme.accentGradient} text-xs font-bold flex items-center gap-2 cursor-pointer self-start sm:self-auto disabled:opacity-60`}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh News
        </button>
      </div>

      {/* Search + Category Pills */}
      <div className={`rounded-3xl border p-5 ${theme.cardBg}`}>
        <div className="relative mb-4">
          <Search
            className={`w-4 h-4 absolute left-3.5 top-3.5 ${theme.textSecondary}`}
          />
          <input
            type="text"
            placeholder="Search health news (e.g. sleep, protein, heart, walking)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 ${theme.inputBg}`}
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {NEWS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                selectedCat === cat
                  ? `bg-gradient-to-r ${theme.accentGradient} border-transparent font-bold`
                  : theme.pillInactive
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* News Article Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <a
            key={item.id}
            href={item.link}
            target="_blank"
            rel="noreferrer"
            className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition hover:scale-[1.01] hover:border-emerald-500/50 ${theme.cardBg}`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {item.category}
                </span>
                <span
                  className={`text-[11px] flex items-center gap-1 ${theme.textSecondary}`}
                >
                  <Clock className="w-3 h-3" /> {item.date}
                </span>
              </div>

              <h3 className={`text-base font-bold leading-snug mb-2 ${theme.textPrimary}`}>
                {item.title}
              </h3>
              <p className={`text-xs leading-relaxed ${theme.textSecondary}`}>
                {item.summary}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/40">
              <span className={`text-[11px] font-semibold ${theme.accentText}`}>
                {item.source}
              </span>
              <span
                className={`text-xs font-bold flex items-center gap-1 ${theme.secondaryText}`}
              >
                Read Article <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}