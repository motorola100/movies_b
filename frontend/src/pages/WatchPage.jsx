import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import api from "../api/client";
import PlayerModal from "../components/PlayerModal";
import StreamingSection from "../components/StreamingSection";
import { isHindi, isCached, isH264, sizeOf } from "../utils/streamHelpers";

const IMG = "https://image.tmdb.org/t/p";

/* Player ke andar video / canvas dhundo (shadow DOM me bhi) */
function findMedia(root) {
  if (!root) return null;
  const v = root.querySelector?.("video");
  if (v) return v;
  const all = root.querySelectorAll?.("*") || [];
  for (const el of all) {
    if (el.shadowRoot) {
      const f = findMedia(el.shadowRoot);
      if (f) return f;
    }
  }
  return root.querySelector?.("canvas") || null;
}

/* Poster bg + live video colors (glass blur) */
function AmbientBackground({ posterUrl, playerBoxRef }) {
  const canvasRef = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    let media = null;

    const id = setInterval(() => {
      if (!media || !media.isConnected) media = findMedia(playerBoxRef.current);
      if (!media) { setLive(false); return; }

      const isVideo = media.tagName === "VIDEO";
      const w = isVideo ? media.videoWidth : media.width;
      const ready = isVideo ? media.readyState >= 2 : w > 0;
      if (!ready || !w) { setLive(false); return; }

      try {
        // drawImage cross-origin video par bhi chalta hai (sirf pixels padhna block hota hai)
        ctx.drawImage(media, 0, 0, cvs.width, cvs.height);
        setLive(true);
      } catch {
        setLive(false);
      }
    }, 120);

    return () => clearInterval(id);
  }, [playerBoxRef]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#0b0b0b]">
      {/* 1) Poster colors */}
      {posterUrl && (
        <img
          src={posterUrl}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover scale-125 blur-[80px] saturate-150 transition-opacity duration-1000 ${
            live ? "opacity-0" : "opacity-80"
          }`}
        />
      )}

      {/* 2) Live video colors */}
      <canvas
        ref={canvasRef}
        width={48}
        height={27}
        className={`absolute inset-0 w-full h-full scale-125 blur-[70px] saturate-150 transition-opacity duration-1000 ${
          live ? "opacity-80" : "opacity-0"
        }`}
      />

      {/* Glass dark overlay */}
      <div className="absolute inset-0 bg-[#0b0b0b]/55 backdrop-blur-sm" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#0b0b0b]/90" />
    </div>
  );
}

export default function WatchPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const playerBoxRef = useRef(null);

  const [details, setDetails] = useState(location.state?.movie || null);
  const [streams, setStreams] = useState([]);
  const [loadingStreams, setLoadingStreams] = useState(true);
  const [currentStream, setCurrentStream] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (details && String(details.tmdb_id || details.id) === String(id)) return;
    let alive = true;
    api.get(`/movie/${id}/details`)
      .then((res) => { if (alive) setDetails(res.data); })
      .catch(() => { if (alive) setDetails(null); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    let alive = true;
    setLoadingStreams(true);
    setCurrentStream(null);
    api.get(`/movie/${id}/streams`)
      .then((res) => { if (alive) setStreams(res?.data?.streams || []); })
      .catch(() => { if (alive) setStreams([]); })
      .finally(() => { if (alive) setLoadingStreams(false); });
    return () => { alive = false; };
  }, [id]);

  const playOrder = useMemo(() => {
    const rank = (fn) => (s) => (fn(s) ? 0 : 1);
    const cacheRank = rank(isCached);
    const h264Rank = rank(isH264);
    const hindiRank = rank(isHindi);
    return [...streams].sort(
      (a, b) =>
        cacheRank(a) - cacheRank(b) ||
        h264Rank(a) - h264Rank(b) ||
        hindiRank(a) - hindiRank(b) ||
        sizeOf(a) - sizeOf(b)
    );
  }, [streams]);

  const active = currentStream || playOrder[0] || null;
  const title = details?.title || details?.name || "";

  const posterPath = details?.backdrop_path || details?.poster_path;
  const posterBg = posterPath ? `${IMG}/w780${posterPath}` : null;

  return (
    <div className="relative min-h-screen text-white pb-20 overflow-x-hidden">
      <AmbientBackground posterUrl={posterBg} playerBoxRef={playerBoxRef} />

      <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 pt-24">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center gap-2 bg-black/40 backdrop-blur-2xl hover:bg-red-600/80 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] px-4 py-2 rounded-xl font-semibold transition"
        >
          <ArrowLeft size={18} /> Back
        </button>

        {/* PLAYER (upar) */}
        <div ref={playerBoxRef}>
          {loadingStreams || !details ? (
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
              {posterBg && (
                <>
                  <img src={posterBg} alt="" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
                </>
              )}
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="animate-spin text-red-500" size={40} />
              </div>
            </div>
          ) : active ? (
            <PlayerModal
              key={active.token}
              inline
              streams={playOrder}
              initialStream={active}
              title={title}
              movie={details}
              onClose={() => navigate(-1)}
            />
          ) : (
            <div className="w-full aspect-video rounded-2xl flex items-center justify-center border border-white/10 bg-black/40 backdrop-blur-2xl text-gray-400">
              Is movie ke liye koi stream nahi mili.
            </div>
          )}
        </div>

        {/* STREAMING AVAILABLE (niche) */}
        <div className="mt-8">
          <StreamingSection
            streams={playOrder}
            loadingStreams={loadingStreams}
            onPlay={(s) => {
              setCurrentStream(s);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </div>
    </div>
  );
}