import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Star } from "lucide-react";
import api from "../api/client";

const IMG = "https://image.tmdb.org/t/p";
const MAX_ITEMS = 18;

const glass =
  "bg-white/[0.06] backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.45)]";

// Alag-alag backend response shapes ko ek format me badlo
function normalize(data, type) {
  const list = Array.isArray(data)
    ? data
    : data?.results || data?.items || data?.movies || data?.shows || data?.series || [];

  return list
    .map((x) => {
      const poster = x.poster_path || x.poster || null;
      const posterUrl = !poster
        ? null
        : /^https?:\/\//.test(poster)
        ? poster
        : `${IMG}/w342${poster}`;
      const date = x.release_date || x.first_air_date || x.year || "";
      return {
        id: x.id ?? x.tmdb_id,
        title: x.title || x.name || "Untitled",
        poster: posterUrl,
        rating: Number(x.vote_average ?? x.rating ?? 0),
        year: String(date).slice(0, 4),
        type: x.media_type === "tv" || x.media_type === "movie" ? x.media_type : type,
      };
    })
    .filter((x) => x.id && x.poster);
}

// TMDB "API Key" (32 chars) ya "Read Access Token" (eyJ... lamba JWT), dono chalenge
function tmdbRequest(type, id, path, key) {
  const isBearer = key.startsWith("eyJ") || key.length > 60;
  const base = `https://api.themoviedb.org/3/${type}/${id}/${path}?language=en-US&page=1`;
  return isBearer
    ? fetch(base, { headers: { Authorization: `Bearer ${key}`, accept: "application/json" } })
    : fetch(`${base}&api_key=${key}`);
}

/**
 * type: "movie" | "tv"
 * id: current movie / series id
 * initial: details object (agar usme recommendations / similar already aaye hon)
 */
export default function MoreLikeThis({ type, id, initial }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [debug, setDebug] = useState([]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setItems([]);
    setDebug([]);
    const log = [];

    const done = (list) => {
      if (alive) setItems(list.slice(0, MAX_ITEMS));
    };

    const load = async () => {
      // 1) details me pehle se data ho to wahi use karo
      const embedded = initial?.recommendations || initial?.similar;
      if (embedded) {
        const list = normalize(embedded, type);
        if (list.length) return done(list);
        log.push("details me recommendations/similar hai par khali (ya poster nahi)");
      } else {
        log.push("details response me recommendations/similar nahi hai");
      }

      // 2) backend se mango
      for (const path of ["recommendations", "similar"]) {
        try {
          const res = await api.get(`/${type}/${id}/${path}`);
          const list = normalize(res.data, type);
          if (list.length) return done(list);
          log.push(`backend /${type}/${id}/${path} chala par 0 items mile`);
        } catch (e) {
          log.push(`backend /${type}/${id}/${path} fail: ${e?.response?.status || e?.message}`);
        }
      }

      // 3) TMDB se seedha (.env me VITE_TMDB_API_KEY)
      const key = (import.meta.env.VITE_TMDB_API_KEY || "").trim();
      if (!key) {
        log.push("VITE_TMDB_API_KEY nahi mili (.env project root me ho aur dev server restart karo)");
        return;
      }
      for (const path of ["recommendations", "similar"]) {
        try {
          const r = await tmdbRequest(type, id, path, key);
          if (!r.ok) {
            log.push(`TMDB ${path} fail: HTTP ${r.status}${r.status === 401 ? " (key galat hai)" : ""}`);
            continue;
          }
          const list = normalize(await r.json(), type);
          if (list.length) return done(list);
          log.push(`TMDB ${path} chala par 0 items mile`);
        } catch (e) {
          log.push(`TMDB ${path} network error: ${e?.message} (ISP/network TMDB API block kar raha ho sakta hai)`);
        }
      }
    };

    load().finally(() => {
      if (!alive) return;
      setDebug(log);
      console.warn("[MoreLikeThis]", log);
      setLoading(false);
    });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, id]);

  // Kuch nahi mila: production me hide, dev me wajah dikhao
  if (!loading && items.length === 0) {
    if (!import.meta.env.DEV) return null;
    return (
      <section>
        <h3 className="text-xl font-extrabold uppercase tracking-wide mb-3">More Like This</h3>
        <div className={`${glass} rounded-2xl p-4 text-xs text-yellow-200 space-y-1`}>
          <p className="font-bold">Data nahi mila (ye box sirf dev mode me dikhta hai):</p>
          {debug.map((d, i) => (
            <p key={i}>• {d}</p>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      <h3 className="text-xl font-extrabold uppercase tracking-wide mb-5">More Like This</h3>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={`${glass} rounded-2xl aspect-[2/3] animate-pulse`} />
            ))
          : items.map((m) => (
              <button
                key={`${m.type}-${m.id}`}
                onClick={() => navigate(`/${m.type}/${m.id}`)}
                className={`group text-left ${glass} rounded-2xl overflow-hidden hover:border-white/25 hover:-translate-y-1 transition duration-300`}
              >
                <div className="relative aspect-[2/3] bg-white/5 overflow-hidden">
                  <img
                    src={m.poster}
                    alt={m.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  {m.rating > 0 && (
                    <span className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur-md border border-white/10 px-1.5 py-0.5 rounded-md text-[11px] font-bold">
                      <Star size={11} className="text-yellow-400" fill="currentColor" />
                      {m.rating.toFixed(1)}
                    </span>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="text-sm font-semibold truncate" title={m.title}>
                    {m.title}
                  </p>
                  {m.year && <p className="text-xs text-gray-400 mt-0.5">{m.year}</p>}
                </div>
              </button>
            ))}
      </div>
    </section>
  );
}