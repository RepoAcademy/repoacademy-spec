const { parse } = require("bcp-47");
const licenses = new Set(require("spdx-license-ids"));

function parseHttps(value) {
  if (!/^https:\/\//i.test(value) || /[\u0000-\u0020\u007f\\]/u.test(value)) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function isLanguage(value) {
  let invalid = false;
  const tag = parse(value, { warning() { invalid = true; } });
  if (invalid || !tag) return false;
  const extensions = tag.extensions.map(({ singleton }) => singleton.toLowerCase());
  const variants = tag.variants.map((variant) => variant.toLowerCase());
  return Boolean(tag.language || tag.irregular || tag.regular || tag.privateuse.length)
    && new Set(extensions).size === extensions.length
    && new Set(variants).size === variants.length;
}

function isYouTube(value) {
  const url = parseHttps(value);
  if (!url || url.port || url.hash) return false;
  const id = /^[A-Za-z0-9_-]{11}$/u;
  if (url.hostname === "youtu.be") return /^\/[A-Za-z0-9_-]{11}$/u.test(url.pathname);
  if (url.hostname !== "youtube.com" && url.hostname !== "www.youtube.com") return false;
  if (url.pathname === "/watch") {
    const ids = url.searchParams.getAll("v");
    return ids.length === 1 && id.test(ids[0]);
  }
  return url.hostname === "www.youtube.com" && /^\/embed\/[A-Za-z0-9_-]{11}$/u.test(url.pathname);
}

function isUtc(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$(?![\s\S])/u.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19);
}

module.exports = {
  "racs-utc": isUtc,
  "racs-language": isLanguage,
  "racs-spdx": (value) => licenses.has(value),
  "racs-https": (value) => Boolean(parseHttps(value)),
  "racs-youtube": isYouTube,
};
