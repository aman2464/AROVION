// Comprehensive Indian & Hindu Festival Calendar (2026 & 2027)
// Categories: "hindu" | "national" | "islamic" | "christian" | "sikh" | "jain_buddhist" | "other"

export const FESTIVAL_CATEGORIES = {
  hindu: { label: "Hindu Festival", color: "#f97316", badgeBg: "bg-orange-500/20 text-orange-300 border-orange-400/40" },
  national: { label: "National Holiday", color: "#38bdf8", badgeBg: "bg-sky-500/20 text-sky-300 border-sky-400/40" },
  islamic: { label: "Islamic Festival", color: "#10b981", badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40" },
  christian: { label: "Christian Holiday", color: "#f43f5e", badgeBg: "bg-rose-500/20 text-rose-300 border-rose-400/40" },
  sikh: { label: "Sikh Festival", color: "#fbbf24", badgeBg: "bg-amber-500/20 text-amber-300 border-amber-400/40" },
  jain_buddhist: { label: "Jain / Buddhist", color: "#c084fc", badgeBg: "bg-purple-500/20 text-purple-300 border-purple-400/40" },
  other: { label: "Cultural / Global", color: "#94a3b8", badgeBg: "bg-slate-500/20 text-slate-300 border-slate-400/40" },
};

export const INDIAN_FESTIVALS = {
  // ===================== 2026 =====================
  "2026-01-01": [{ name: "New Year's Day", type: "other", icon: "🎉" }],
  "2026-01-12": [{ name: "Swami Vivekananda Jayanti / Youth Day", type: "national", icon: "🇮🇳" }],
  "2026-01-13": [{ name: "Lohri", type: "hindu", icon: "🔥" }],
  "2026-01-14": [
    { name: "Makar Sankranti", type: "hindu", icon: "🪁" },
    { name: "Pongal / Magh Bihu", type: "hindu", icon: "🌾" },
  ],
  "2026-01-23": [
    { name: "Vasant Panchami (Saraswati Puja)", type: "hindu", icon: "🌼" },
    { name: "Netaji Subhas Chandra Bose Jayanti", type: "national", icon: "🇮🇳" },
  ],
  "2026-01-26": [{ name: "Republic Day", type: "national", icon: "🇮🇳" }],
  "2026-02-01": [{ name: "Guru Ravidas Jayanti / Thaipusam", type: "hindu", icon: "🙏" }],
  "2026-02-15": [{ name: "Maha Shivaratri", type: "hindu", icon: "🔱" }],
  "2026-02-19": [{ name: "Chhatrapati Shivaji Maharaj Jayanti", type: "national", icon: "🚩" }],
  "2026-03-03": [{ name: "Holika Dahan / Chhoti Holi", type: "hindu", icon: "🔥" }],
  "2026-03-04": [{ name: "Holi (Rangwali Holi)", type: "hindu", icon: "🎨" }],
  "2026-03-19": [{ name: "Ugadi / Gudi Padwa / Chaitra Navratri", type: "hindu", icon: "🪔" }],
  "2026-03-20": [
    { name: "Jamat Ul-Vida / Parsi New Year (Navroz)", type: "other", icon: "🌙" },
  ],
  "2026-03-21": [{ name: "Eid-ul-Fitr (Ramzan Eid)", type: "islamic", icon: "🌙" }],
  "2026-03-26": [{ name: "Rama Navami", type: "hindu", icon: "🏹" }],
  "2026-03-31": [{ name: "Mahavir Jayanti", type: "jain_buddhist", icon: "☸️" }],
  "2026-04-02": [{ name: "Hanuman Jayanti", type: "hindu", icon: "🚩" }],
  "2026-04-03": [{ name: "Good Friday", type: "christian", icon: "✝️" }],
  "2026-04-05": [{ name: "Easter Sunday", type: "christian", icon: "🐣" }],
  "2026-04-14": [
    { name: "Baisakhi / Vishu / Tamil New Year", type: "sikh", icon: "🌾" },
    { name: "Dr. B.R. Ambedkar Jayanti", type: "national", icon: "🇮🇳" },
  ],
  "2026-04-15": [{ name: "Pohela Boishakh / Bohag Bihu", type: "hindu", icon: "🎊" }],
  "2026-04-19": [{ name: "Akshaya Tritiya", type: "hindu", icon: "✨" }],
  "2026-05-01": [
    { name: "Buddha Purnima", type: "jain_buddhist", icon: "🪷" },
    { name: "International Workers' Day", type: "other", icon: "🛠️" },
  ],
  "2026-05-16": [{ name: "Vat Savitri Vrat", type: "hindu", icon: "🌳" }],
  "2026-05-27": [{ name: "Eid-ul-Zuha (Bakrid)", type: "islamic", icon: "🌙" }],
  "2026-06-21": [{ name: "International Yoga Day", type: "other", icon: "🧘" }],
  "2026-06-26": [{ name: "Muharram (Ashura)", type: "islamic", icon: "🕌" }],
  "2026-07-16": [{ name: "Jagannath Rath Yatra", type: "hindu", icon: "🛕" }],
  "2026-07-25": [{ name: "Ashadhi / Devshayani Ekadashi", type: "hindu", icon: "🙏" }],
  "2026-07-29": [{ name: "Guru Purnima", type: "hindu", icon: "🙏" }],
  "2026-08-15": [
    { name: "Independence Day", type: "national", icon: "🇮🇳" },
    { name: "Hariyali Teej / Parsi New Year", type: "hindu", icon: "🌿" },
  ],
  "2026-08-17": [{ name: "Nag Panchami", type: "hindu", icon: "🐍" }],
  "2026-08-26": [
    { name: "Onam (Thiruvonam)", type: "hindu", icon: "🌺" },
    { name: "Milad-un-Nabi (Eid-e-Milad)", type: "islamic", icon: "🌙" },
  ],
  "2026-08-28": [{ name: "Raksha Bandhan", type: "hindu", icon: "🧵" }],
  "2026-09-04": [{ name: "Krishna Janmashtami", type: "hindu", icon: "🦚" }],
  "2026-09-14": [{ name: "Ganesh Chaturthi", type: "hindu", icon: "🐘" }],
  "2026-09-17": [{ name: "Vishwakarma Puja", type: "hindu", icon: "⚙️" }],
  "2026-09-25": [{ name: "Anant Chaturdashi", type: "hindu", icon: "🙏" }],
  "2026-10-02": [{ name: "Gandhi Jayanti", type: "national", icon: "🇮🇳" }],
  "2026-10-10": [{ name: "Mahalaya Amavasya", type: "hindu", icon: "🪔" }],
  "2026-10-11": [{ name: "Sharad Navratri Begins", type: "hindu", icon: "🔱" }],
  "2026-10-17": [{ name: "Maha Saptami", type: "hindu", icon: "🌺" }],
  "2026-10-18": [{ name: "Durga Ashtami", type: "hindu", icon: "🌺" }],
  "2026-10-19": [{ name: "Maha Navami", type: "hindu", icon: "🌺" }],
  "2026-10-20": [{ name: "Dussehra (Vijayadashami)", type: "hindu", icon: "🏹" }],
  "2026-10-25": [{ name: "Sharad Purnima", type: "hindu", icon: "🌕" }],
  "2026-10-26": [{ name: "Maharishi Valmiki Jayanti", type: "hindu", icon: "📜" }],
  "2026-10-29": [{ name: "Karwa Chauth", type: "hindu", icon: "🌙" }],
  "2026-11-06": [{ name: "Dhanteras", type: "hindu", icon: "🪙" }],
  "2026-11-08": [{ name: "Diwali (Deepavali) & Naraka Chaturdashi", type: "hindu", icon: "🪔" }],
  "2026-11-09": [{ name: "Govardhan Puja", type: "hindu", icon: "⛰️" }],
  "2026-11-11": [{ name: "Bhai Dooj", type: "hindu", icon: "🪔" }],
  "2026-11-15": [{ name: "Chhath Puja", type: "hindu", icon: "🌅" }],
  "2026-11-24": [
    { name: "Guru Nanak Jayanti", type: "sikh", icon: "🪯" },
    { name: "Kartik Purnima / Dev Diwali", type: "hindu", icon: "🪔" },
  ],
  "2026-12-16": [{ name: "Dhanu Sankranti", type: "hindu", icon: "☀️" }],
  "2026-12-20": [{ name: "Gita Jayanti & Mokshada Ekadashi", type: "hindu", icon: "📖" }],
  "2026-12-23": [{ name: "Hazrat Ali's Birthday", type: "islamic", icon: "🌙" }],
  "2026-12-24": [{ name: "Christmas Eve", type: "christian", icon: "🎄" }],
  "2026-12-25": [{ name: "Christmas Day", type: "christian", icon: "🎅" }],
  "2026-12-31": [{ name: "New Year's Eve", type: "other", icon: "🎆" }],

  // ===================== 2027 =====================
  "2027-01-01": [{ name: "New Year's Day", type: "other", icon: "🎉" }],
  "2027-01-12": [{ name: "Swami Vivekananda Jayanti / Youth Day", type: "national", icon: "🇮🇳" }],
  "2027-01-14": [{ name: "Lohri", type: "hindu", icon: "🔥" }],
  "2027-01-15": [
    { name: "Makar Sankranti / Pongal", type: "hindu", icon: "🪁" },
    { name: "Guru Gobind Singh Jayanti", type: "sikh", icon: "🪯" },
  ],
  "2027-01-23": [{ name: "Netaji Subhas Chandra Bose Jayanti", type: "national", icon: "🇮🇳" }],
  "2027-01-26": [{ name: "Republic Day", type: "national", icon: "🇮🇳" }],
  "2027-02-11": [{ name: "Vasant Panchami (Saraswati Puja)", type: "hindu", icon: "🌼" }],
  "2027-02-19": [{ name: "Chhatrapati Shivaji Maharaj Jayanti", type: "national", icon: "🚩" }],
  "2027-02-20": [{ name: "Guru Ravidas Jayanti", type: "hindu", icon: "🙏" }],
  "2027-03-06": [{ name: "Maha Shivaratri", type: "hindu", icon: "🔱" }],
  "2027-03-10": [{ name: "Eid-ul-Fitr (Ramzan Eid)", type: "islamic", icon: "🌙" }],
  "2027-03-21": [{ name: "Holika Dahan / Parsi New Year", type: "hindu", icon: "🔥" }],
  "2027-03-22": [{ name: "Holi (Rangwali Holi)", type: "hindu", icon: "🎨" }],
  "2027-03-26": [{ name: "Good Friday", type: "christian", icon: "✝️" }],
  "2027-03-28": [{ name: "Easter Sunday", type: "christian", icon: "🐣" }],
  "2027-04-07": [{ name: "Ugadi / Gudi Padwa / Chaitra Navratri", type: "hindu", icon: "🪔" }],
  "2027-04-14": [
    { name: "Baisakhi / Vishu / Bihu", type: "sikh", icon: "🌾" },
    { name: "Dr. B.R. Ambedkar Jayanti", type: "national", icon: "🇮🇳" },
  ],
  "2027-04-15": [{ name: "Rama Navami", type: "hindu", icon: "🏹" }],
  "2027-04-19": [{ name: "Mahavir Jayanti", type: "jain_buddhist", icon: "☸️" }],
  "2027-04-20": [{ name: "Hanuman Jayanti", type: "hindu", icon: "🚩" }],
  "2027-05-09": [{ name: "Akshaya Tritiya", type: "hindu", icon: "✨" }],
  "2027-05-17": [{ name: "Eid-ul-Zuha (Bakrid)", type: "islamic", icon: "🌙" }],
  "2027-05-20": [{ name: "Buddha Purnima", type: "jain_buddhist", icon: "🪷" }],
  "2027-06-04": [{ name: "Vat Savitri Vrat", type: "hindu", icon: "🌳" }],
  "2027-06-13": [{ name: "Ganga Dussehra", type: "hindu", icon: "🌊" }],
  "2027-06-16": [{ name: "Muharram (Ashura)", type: "islamic", icon: "🕌" }],
  "2027-06-21": [{ name: "International Yoga Day", type: "other", icon: "🧘" }],
  "2027-07-05": [{ name: "Jagannath Rath Yatra", type: "hindu", icon: "🛕" }],
  "2027-07-18": [{ name: "Guru Purnima", type: "hindu", icon: "🙏" }],
  "2027-08-04": [{ name: "Hariyali Teej", type: "hindu", icon: "🌿" }],
  "2027-08-15": [
    { name: "Independence Day", type: "national", icon: "🇮🇳" },
    { name: "Milad-un-Nabi (Eid-e-Milad)", type: "islamic", icon: "🌙" },
  ],
  "2027-08-17": [{ name: "Raksha Bandhan", type: "hindu", icon: "🧵" }],
  "2027-08-25": [{ name: "Krishna Janmashtami", type: "hindu", icon: "🦚" }],
  "2027-09-04": [{ name: "Ganesh Chaturthi", type: "hindu", icon: "🐘" }],
  "2027-09-12": [{ name: "Onam (Thiruvonam)", type: "hindu", icon: "🌺" }],
  "2027-09-14": [{ name: "Anant Chaturdashi", type: "hindu", icon: "🙏" }],
  "2027-09-17": [{ name: "Vishwakarma Puja", type: "hindu", icon: "⚙️" }],
  "2027-09-30": [{ name: "Sharad Navratri Begins", type: "hindu", icon: "🔱" }],
  "2027-10-02": [{ name: "Gandhi Jayanti", type: "national", icon: "🇮🇳" }],
  "2027-10-07": [{ name: "Durga Ashtami", type: "hindu", icon: "🌺" }],
  "2027-10-08": [{ name: "Maha Navami", type: "hindu", icon: "🌺" }],
  "2027-10-09": [{ name: "Dussehra (Vijayadashami)", type: "hindu", icon: "🏹" }],
  "2027-10-14": [{ name: "Sharad Purnima", type: "hindu", icon: "🌕" }],
  "2027-10-18": [{ name: "Karwa Chauth", type: "hindu", icon: "🌙" }],
  "2027-10-27": [{ name: "Dhanteras", type: "hindu", icon: "🪙" }],
  "2027-10-29": [{ name: "Diwali (Deepavali)", type: "hindu", icon: "🪔" }],
  "2027-10-30": [{ name: "Govardhan Puja", type: "hindu", icon: "⛰️" }],
  "2027-10-31": [{ name: "Bhai Dooj", type: "hindu", icon: "🪔" }],
  "2027-11-04": [{ name: "Chhath Puja", type: "hindu", icon: "🌅" }],
  "2027-11-14": [
    { name: "Guru Nanak Jayanti", type: "sikh", icon: "🪯" },
    { name: "Dev Diwali / Children's Day", type: "hindu", icon: "🪔" },
  ],
  "2027-12-09": [{ name: "Gita Jayanti", type: "hindu", icon: "📖" }],
  "2027-12-25": [{ name: "Christmas Day", type: "christian", icon: "🎅" }],
};

export function getFestivalsForDate(isoDate) {
  return INDIAN_FESTIVALS[isoDate] || [];
}

export function getUpcomingFestivals(fromIsoDate, limit = 5) {
  return Object.entries(INDIAN_FESTIVALS)
    .filter(([date]) => date >= fromIsoDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, limit)
    .map(([date, list]) => ({ date, list }));
}