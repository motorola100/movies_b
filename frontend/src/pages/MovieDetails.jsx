import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/client";
import {
  Play, Loader2, Star, Share2, ArrowLeft, Plus, Heart,
  TrendingUp, Clock, Film,
} from "lucide-react";
import MoreLikeThis from "../components/MoreLikeThis";

const IMG = "https://image.tmdb.org/t/p";

const fmtRuntime = (min) => (min ? `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m` : null);
const fmtDate = (d) =>
  d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : null;
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

/* ---------- Glassmorphism helpers ---------- */
const glass = "bg-white/[0.06] backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.45)]";
const glassStrong = "bg-black/40 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]";

const blurLayer = (px, from, to) => {
  const mask = `linear-gradient(to bottom, transparent ${from}%, #000 ${to}%, #000 100%)`;
  return {
    backdropFilter: `blur(${px}px)`,
    WebkitBackdropFilter: `blur(${px}px)`,
    maskImage: mask,
    WebkitMaskImage: mask,
  };
};

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [tab, setTab] = useState('overview');
  const [inList, setInList] = useState(false);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setDetails(null);
    api.get(`/movie/${id}/details`)
      .then(res => setDetails(res.data))
      .catch(() => setDetails(null));
  }, [id]);

  if (!details) {
    return (
      <div className="min-h-screen bg-[#0b0b0b] flex items-center justify-center text-red-500">
        <Loader2 className="animate-spin" size={48} />
      </div>
    );
  }

  const d = details || {};
  const title = d.title || "Untitled";
  const overview = d.overview || "";
  const dateRaw = d.release_date || '';
  const year = dateRaw.slice(0, 4);
  const runtimeMin = d.runtime;
  const rating = d.vote_average;
  const votes = d.vote_count;
  const genres = (d.genres || []).map(g => (typeof g === 'string' ? g : g.name));

  const bgPath = d.backdrop_path || d.poster_path;
  const backdrop = bgPath ? `${IMG}/w1280${bgPath}` : null;
  const ambient = bgPath ? `${IMG}/w300${bgPath}` : null;

  const logo = d.images?.logos?.find(l => l.iso_639_1 === 'en') || d.images?.logos?.[0];
  const logoUrl = logo ? `${IMG}/w500${logo.file_path}` : null;

  const castFull = d.credits?.cast || [];
  const crew = d.credits?.crew || [];
  const director = uniq(crew.filter(c => c.job === 'Director').map(c => c.name)).join(', ');
  const writer = uniq(crew.filter(c => ['Writer', 'Screenplay', 'Story'].includes(c.job)).map(c => c.name)).join(', ');
  const language = uniq((d.spoken_languages || []).map(l => l.english_name || l.name)).join(', ');
  const country = uniq((d.production_countries || []).map(c => c.name)).join(', ');
  const status = d.status;

  const trailer = (d.videos?.results || []).find(v => v.site === 'YouTube' && v.type === 'Trailer')
    || (d.videos?.results || []).find(v => v.site === 'YouTube');

  const detailRows = [
    ['Director', director],
    ['Writer', writer],
    ['Cast', castFull.slice(0, 14).map(c => c.name).join(', ')],
    ['Genre', genres.join(', ')],
    ['Release date', fmtDate(dateRaw)],
    ['Runtime', fmtRuntime(runtimeMin)],
    ['Language', language],
    ['Country', country],
    ['Status', status],
    ['Rating', rating ? `${Number(rating).toFixed(1)}/10${votes ? ` · ${votes.toLocaleString()} votes` : ''}` : null],
  ].filter(([, v]) => v);

  const handleShare = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url: window.location.href });
      else await navigator.clipboard.writeText(window.location.href);
    } catch { }
  };

  // 🟢 Ab popup nahi, naya page khulega
  const handleWatchNow = () => {
    navigate(`/watch/${id}`, { state: { movie: d } });
  };

  const circleBtn = (active) =>
    `w-14 h-14 rounded-full border flex items-center justify-center transition backdrop-blur-md ${active ? 'bg-red-600 border-red-600 shadow-[0_0_20px_rgba(220,38,38,0.6)]' : 'bg-white/10 border-white/25 hover:border-red-500 hover:bg-white/20'}`;

  const tabBtn = (key, label) => (
    <button key={key} onClick={() => setTab(key)} className={`relative px-5 py-4 text-sm md:text-base font-extrabold tracking-wider uppercase transition ${tab === key ? 'text-white' : 'text-gray-400 hover:text-gray-200'}`}>
      {label}
      {tab === key && <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-red-600 shadow-[0_0_12px_rgba(220,38,38,0.9)]" />}
    </button>
  );

  return (
    <div className="relative min-h-screen bg-[#0b0b0b] text-white pb-20 overflow-x-hidden">
      {ambient && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img src={ambient} alt="" className="w-full h-full object-cover scale-125 blur-[80px] saturate-150 opacity-70" />
          <div className="absolute inset-0 bg-[#0b0b0b]/55" />
        </div>
      )}

      {backdrop && (
        <div
          className="absolute top-0 inset-x-0 h-[150vh] z-[1] pointer-events-none"
          style={{
            maskImage: 'linear-gradient(to bottom, #000 0%, #000 65%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 65%, transparent 100%)',
          }}
        >
          <img src={backdrop} alt="" className="absolute inset-0 w-full h-full object-cover object-top" />
          <div className="absolute inset-0" style={blurLayer(2, 25, 40)} />
          <div className="absolute inset-0" style={blurLayer(6, 38, 52)} />
          <div className="absolute inset-0" style={blurLayer(12, 50, 64)} />
          <div className="absolute inset-0" style={blurLayer(22, 62, 76)} />
          <div className="absolute inset-0" style={blurLayer(36, 74, 90)} />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/35 via-40% to-[#0b0b0b]/90" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
        </div>
      )}

      <div className="relative z-10">
        <section className="relative min-h-[88vh] flex items-end">
          <button onClick={() => navigate(-1)} className={`absolute top-24 left-5 md:left-10 z-10 flex items-center gap-2 ${glassStrong} hover:bg-red-600/80 px-4 py-2 rounded-xl font-semibold transition`}>
            <ArrowLeft size={18} /> Back
          </button>

          <div className="relative w-full px-5 md:px-12 pb-14 pt-28">
            {logoUrl ? (
              <img src={logoUrl} alt={title} className="max-h-40 md:max-h-56 max-w-[85%] md:max-w-xl object-contain object-left mb-6 drop-shadow-[0_4px_24px_rgba(0,0,0,0.7)]" />
            ) : (
              <h1 className="text-5xl md:text-8xl font-black tracking-wide leading-none mb-6 max-w-4xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.7)]">{title}</h1>
            )}

            <div className="flex flex-wrap items-center gap-4 text-gray-200 font-medium">
              {rating ? (
                <span className="flex items-center gap-1.5 text-red-500 font-bold">
                  <Star size={16} className="text-yellow-400" fill="currentColor" /> {Number(rating).toFixed(1)}
                </span>
              ) : null}
              {year && <span>{year}</span>}
              {runtimeMin && <span>{fmtRuntime(runtimeMin)}</span>}
              <span className="text-xs font-bold border border-white/50 px-1.5 py-0.5 rounded">HD</span>
            </div>

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {genres.map(g => <span key={g} className="text-sm bg-white/10 backdrop-blur-md border border-white/15 px-4 py-1.5 rounded-full">{g}</span>)}
              </div>
            )}

            {overview && <p className="mt-5 text-gray-100 md:text-lg leading-relaxed max-w-3xl line-clamp-3 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">{overview}</p>}

            <div className="flex items-center gap-3 mt-7">
              <button
                onClick={handleWatchNow}
                className="bg-white text-black hover:bg-red-600 hover:text-white font-bold px-8 h-14 rounded-xl flex items-center gap-3 text-lg transition shadow-[0_8px_30px_rgba(255,255,255,0.15)]"
              >
                <Play size={18} fill="currentColor" />
                Watch Now
              </button>
              <button onClick={() => setInList(v => !v)} className={circleBtn(inList)}><Plus size={22} /></button>
              <button onClick={() => setLiked(v => !v)} className={circleBtn(liked)}><Heart size={22} fill={liked ? 'white' : 'none'} /></button>
              <button onClick={handleShare} className={circleBtn(false)}><Share2 size={20} /></button>
            </div>
          </div>
        </section>

        <div className="border-b border-white/10 flex justify-center bg-black/30 backdrop-blur-xl sticky top-[72px] z-40">
          {tabBtn('overview', 'Overview')}
          {tabBtn('details', 'Details')}
          {tabBtn('trailer', 'Trailer')}
        </div>

        <div className="px-5 md:px-11 py-8 space-y-10 max-w-7xl mx-auto">
          {tab === 'overview' && (
            <>
              <div className={`grid grid-cols-2 md:grid-cols-4 ${glass} rounded-2xl overflow-hidden`}>
                <div className="flex items-center gap-4 p-6 md:border-r border-white/10">
                  <Star size={26} className="text-yellow-400" fill="currentColor" />
                  <div><p className="font-bold text-lg">{rating ? `${Number(rating).toFixed(1)}/10` : 'N/A'}</p><p className="text-sm text-gray-400">{votes ? `${votes.toLocaleString()} votes` : 'Rating'}</p></div>
                </div>
                <div className="flex items-center gap-4 p-6 md:border-r border-white/10">
                  <TrendingUp size={26} className="text-emerald-400" />
                  <div><p className="font-bold text-lg">{status || 'N/A'}</p><p className="text-sm text-gray-400">Status</p></div>
                </div>
                <div className="flex items-center gap-4 p-6 md:border-r border-white/10">
                  <Clock size={26} className="text-violet-400" />
                  <div><p className="font-bold text-lg">{fmtRuntime(runtimeMin) || 'N/A'}</p><p className="text-sm text-gray-400">Runtime</p></div>
                </div>
                <div className="flex items-center gap-4 p-6">
                  <Film size={26} className="text-sky-400" />
                  <div><p className="font-bold text-lg">Movie</p><p className="text-sm text-gray-400">Type</p></div>
                </div>
              </div>

              {overview && (
                <div className={`${glass} rounded-2xl p-6`}>
                  <h2 className="text-xl font-bold mb-2">{title} {year && `(${year})`}</h2>
                  <p className="text-gray-300 text-lg leading-relaxed">{overview}</p>
                </div>
              )}

              {castFull.length > 0 && (
                <div>
                  <h3 className="text-xl font-extrabold uppercase mb-6">Top Cast</h3>
                  <div className="flex gap-4 overflow-x-auto pb-4">
                    {castFull.slice(0, 16).map(c => (
                      <div key={c.id || c.name} className={`w-28 shrink-0 text-center ${glass} rounded-2xl py-4 px-2`}>
                        {c.profile_path ? (
                          <img src={`${IMG}/w185${c.profile_path}`} alt={c.name} className="w-20 h-20 rounded-full object-cover mx-auto border-2 border-white/20" />
                        ) : (
                          <div className="w-20 h-20 rounded-full mx-auto bg-white/10 border-2 border-white/20 flex items-center justify-center text-2xl font-bold text-red-500">{c.name?.[0]}</div>
                        )}
                        <p className="text-sm font-semibold mt-2 leading-tight">{c.name}</p>
                        {c.character && <p className="text-xs text-gray-400 mt-0.5 leading-tight">{c.character}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'details' && (
            <div className={`max-w-4xl ${glass} rounded-2xl px-6`}>
              {detailRows.map(([k, v]) => (
                <div key={k} className="flex gap-4 py-4 border-b border-white/10 last:border-b-0">
                  <div className="w-40 md:w-56 shrink-0 text-gray-400">{k}</div>
                  <div className="text-gray-100">{v}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'trailer' && (
            trailer ? (
              <div className="max-w-5xl mx-auto aspect-video rounded-2xl overflow-hidden border border-white/10 shadow-[0_8px_40px_rgba(0,0,0,0.6)]">
                <iframe className="w-full h-full" src={`https://www.youtube.com/embed/${trailer.key}`} title="Trailer" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </div>
            ) : <p className="text-gray-400 text-center py-16">Trailer available nahi hai.</p>
          )}
        </div>

        {/* MORE LIKE THIS */}
        <div className="px-5 md:px-11 pb-12 max-w-7xl mx-auto">
          <MoreLikeThis type="movie" id={id} initial={d} />
        </div>
      </div>
    </div>
  );
}