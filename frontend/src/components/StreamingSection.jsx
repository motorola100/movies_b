import { useState, useMemo } from "react";
import {
  Play, Loader2, Download, HardDrive, Languages,
  CheckCircle2, AlertCircle,
} from "lucide-react";
import {
  isHindi, isCached, isH264, sizeOf, cleanTitle, cleanServerName,
} from "../utils/streamHelpers";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const glass =
  "bg-white/[0.06] backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.45)]";

export default function StreamingSection({ streams, loadingStreams, onPlay }) {
  const [activeLang, setActiveLang] = useState("all");

  const languages = useMemo(() => {
    const set = new Set();
    streams.forEach((s) => {
      if (s.languages?.length) s.languages.forEach((l) => set.add(l.name || "Other"));
      else if (isHindi(s)) set.add("Hindi");
      else set.add("Other");
    });
    return [...set].filter((l) => l !== "Unknown");
  }, [streams]);

  const filtered = useMemo(() => {
    if (activeLang === "all") return streams;
    return streams.filter((s) => {
      if (s.languages?.length) return s.languages.some((l) => (l.name || "Other") === activeLang);
      if (isHindi(s)) return activeLang === "Hindi";
      return activeLang === "Other";
    });
  }, [streams, activeLang]);

  const grouped = useMemo(() => {
    const order = ["2160p", "1080p", "720p", "480p", "Unknown"];
    const map = new Map();
    filtered.forEach((s) => {
      const q = s.quality || "Unknown";
      if (!map.has(q)) map.set(q, []);
      map.get(q).push(s);
    });
    for (const [, arr] of map) {
      arr.sort((a, b) => {
        const cacheA = isCached(a) ? 0 : 1;
        const cacheB = isCached(b) ? 0 : 1;
        if (cacheA !== cacheB) return cacheA - cacheB;
        const hA = isH264(a) ? 0 : 1;
        const hB = isH264(b) ? 0 : 1;
        if (hA !== hB) return hA - hB;
        return sizeOf(a) - sizeOf(b);
      });
    }
    return order.filter((q) => map.has(q)).map((q) => ({ quality: q, items: map.get(q) }));
  }, [filtered]);

  if (loadingStreams) {
    return (
      <div className={`${glass} rounded-2xl p-8 flex items-center justify-center gap-3 text-gray-300`}>
        <Loader2 className="animate-spin text-red-500" size={22} />
        <span>Streams load ho rahe hain...</span>
      </div>
    );
  }

  if (!streams.length) {
    return (
      <div className={`${glass} rounded-2xl p-8 text-center text-gray-400`}>
        <AlertCircle className="mx-auto mb-3 text-yellow-500" size={28} />
        <p>Is movie ke liye abhi koi stream available nahi hai.</p>
      </div>
    );
  }

  return (
    <div className={`${glass} rounded-2xl overflow-hidden`}>
      {languages.length > 1 && (
        <div className="px-5 sm:px-6 py-3 border-b border-white/10 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveLang("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              activeLang === "all"
                ? "bg-red-600 border-red-600 text-white"
                : "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10"
            }`}
          >
            All ({streams.length})
          </button>
          {languages.map((l) => {
            const count = streams.filter((s) =>
              s.languages?.length
                ? s.languages.some((x) => (x.name || "Other") === l)
                : (isHindi(s) ? "Hindi" : "Other") === l
            ).length;
            return (
              <button
                key={l}
                onClick={() => setActiveLang(l)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  activeLang === l
                    ? "bg-red-600 border-red-600 text-white"
                    : "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10"
                }`}
              >
                {l} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="divide-y divide-white/10">
        {grouped.map(({ quality, items }) => (
          <div key={quality} className="px-5 sm:px-6 py-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                {quality}
              </span>
              <span className="text-xs text-gray-500">
                {items.length} option{items.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="space-y-2">
              {items.map((s) => {
                const cached = isCached(s);
                const langName = s.languages?.length
                  ? s.languages.map((l) => l.name).join(" + ")
                  : isHindi(s) ? "Hindi" : "Other";
                const displayFileName = cleanTitle(s.file_title || s.name);
                const displayServer = cleanServerName(s.name);

                return (
                  <div
                    key={s.token}
                    className="group bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-xl p-3 sm:p-4 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          {cached && (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded flex items-center gap-1">
                              <CheckCircle2 size={10} /> Cached
                            </span>
                          )}
                          {s.codec?.map((c) => (
                            <span
                              key={c}
                              className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                c === "H.264"
                                  ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
                                  : c === "HEVC"
                                  ? "bg-orange-500/15 text-orange-300 border-orange-500/30"
                                  : "bg-purple-500/15 text-purple-300 border-purple-500/30"
                              }`}
                            >
                              {c}
                            </span>
                          ))}
                          {s.audio?.map((a) => (
                            <span
                              key={a}
                              className="text-[10px] font-bold uppercase tracking-wider bg-zinc-500/15 text-zinc-300 border border-zinc-500/30 px-1.5 py-0.5 rounded"
                            >
                              {a}
                            </span>
                          ))}
                          {s.source && s.source !== "Unknown" && (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-pink-500/15 text-pink-300 border border-pink-500/30 px-1.5 py-0.5 rounded">
                              {s.source}
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-gray-200 truncate" title={displayFileName}>
                          {displayFileName}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <HardDrive size={12} />
                            {s.size && s.size !== "Size not provided" ? s.size : "Size N/A"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Languages size={12} />
                            {langName}
                          </span>
                          {/* <span className="text-gray-400">{displayServer}</span>     */}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => onPlay(s)}
                          className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-bold px-4 py-2 rounded-lg text-sm transition shadow-[0_4px_14px_rgba(220,38,38,0.4)]"
                        >
                          <Play size={15} fill="currentColor" />
                          Play
                        </button>
                        <a
                          href={`${API_BASE}/api/download/${s.token}`}
                          download
                          className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold px-4 py-2 rounded-lg text-sm transition"
                        >
                          <Download size={15} />
                          <span className="hidden sm:inline">Download</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 sm:px-6 py-3 border-t border-white/10 text-[11px] sm:text-xs text-gray-500 flex items-center gap-2">
        <AlertCircle size={12} />
        <span>Cached streams sabse pehle chalti hain. H.264 broad compatibility ke liye best hai.</span>
      </div>
    </div>
  );
}