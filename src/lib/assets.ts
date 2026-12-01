// Brand images are served from /public so they work on any static host.
export const LOGO_URL = "/tsug-logo.png";
export const VERIFY_URL = "/tsug-verify.png";
export const COVER_URL = "/tsug-cover.jpg";
export const AVATAR_BRENNAN_URL = "/avatar-brennan.jpg";

/** Lovable-managed OAuth (/~oauth) only exists on Lovable hosting. */
export const isOAuthAvailable = () =>
  typeof window !== "undefined" && /(^|\.)(lovable\.app|lovableproject\.com|lovable\.dev|localhost)$/.test(window.location.hostname);
