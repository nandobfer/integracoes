"use client";

// src/core/pusher-url.ts
var TLS_PROTOCOLS = /* @__PURE__ */ new Set(["https:", "wss:"]);
var PLAIN_PROTOCOLS = /* @__PURE__ */ new Set(["http:", "ws:"]);
function parsePusherUrl(raw) {
  const value = raw?.trim();
  if (!value) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const useTLS = TLS_PROTOCOLS.has(url.protocol);
  if (!useTLS && !PLAIN_PROTOCOLS.has(url.protocol)) return null;
  if (!url.hostname || url.username || url.password) return null;
  if (url.pathname !== "" && url.pathname !== "/" || url.search || url.hash) return null;
  const port = url.port ? Number(url.port) : useTLS ? 443 : 80;
  return { host: url.hostname, port, useTLS };
}
function isValidPusherUrl(raw) {
  return parsePusherUrl(raw) !== null;
}
function parsePusherClientUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.search || url.hash) return null;
  const origin = parsePusherUrl(`${url.protocol}//${url.host}`);
  if (!origin || url.username || url.password) return null;
  return { ...origin, path: url.pathname.replace(/\/+$/, "") };
}
function parsePusherClientUrls(raw) {
  const parts = (raw ?? "").split(/[\s,]+/).filter(Boolean);
  if (parts.length === 0) return null;
  const endpoints = [];
  for (const part of parts) {
    const endpoint = parsePusherClientUrl(part);
    if (!endpoint) return null;
    endpoints.push(endpoint);
  }
  return endpoints;
}
function isValidPusherClientUrls(raw) {
  return parsePusherClientUrls(raw) !== null;
}
function pickPusherClientEndpoint(endpoints, page) {
  if (endpoints.length === 0) return null;
  if (!page) return endpoints[0];
  const pageTLS = page.protocol === "https:";
  return endpoints.find((e) => e.host === page.hostname && e.useTLS === pageTLS) ?? endpoints.find((e) => e.host === page.hostname) ?? endpoints.find((e) => e.useTLS === pageTLS) ?? endpoints[0];
}

export {
  isValidPusherUrl,
  parsePusherClientUrls,
  isValidPusherClientUrls,
  pickPusherClientEndpoint
};
