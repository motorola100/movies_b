export const isHindi = (s) =>
  s.is_hindi ||
  s.languages?.some((l) => l.code === "hi" || /hindi/i.test(l.name || "")) ||
  /hindi|\bhin\b/i.test(s.file_title || "");

export const isCached = (s) => !!(s.cached || s.is_torbox_cached);
export const isH264 = (s) => Array.isArray(s.codec) && s.codec.includes("H.264");

export const sizeOf = (s) => {
  if (Number(s.size_bytes) > 0) return Number(s.size_bytes);
  const m = String(s.size || "").match(/([\d.]+)\s*(TB|GB|MB|KB)/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const mult = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }[m[2].toUpperCase()];
  return parseFloat(m[1]) * mult;
};

// FSL, size, website names hata kar sirf asli naam
export const cleanTitle = (title) => {
  if (!title) return "Unknown Stream";
  let t = title;
  t = t.replace(/\[.*?\]/g, "");
  t = t.replace(/4khdhub|torrentgalaxy|vegamovies|hdhub4u|moviesmod|filmyzilla|katmovie/gi, "");
  t = t.replace(/\.(mkv|mp4|avi|webm|mov)$/i, "");
  t = t.replace(/\s+/g, " ").trim();
  t = t.replace(/^[-.]+|[-.]+$/g, "").trim();
  return t || "Unknown Stream";
};

// Server name: .com/.org hata kar capitalize
export const cleanServerName = (name) => {
  if (!name || name === "Addon") return "Server";
  const clean = name.split(".")[0];
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};