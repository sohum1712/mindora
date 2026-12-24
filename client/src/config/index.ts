// API Configuration
// Production builds default to the same origin (`/api`, e.g. behind nginx or a platform rewrite);
// development talks to the local API. Override with VITE_API_BASE_URL at build time.
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api');
// The chat endpoint lives on the main API (POST /api/chat). VITE_CHAT_API_BASE_URL is only for the optional standalone chat service.
export const CHAT_API_BASE_URL: string = import.meta.env.VITE_CHAT_API_BASE_URL || API_BASE_URL;

// Tavus Configuration
export const TAVUS_CONFIG = {
  REPLICA_ID: import.meta.env.VITE_TAVUS_REPLICA_ID,
  DEFAULT_PERSONA_ID: import.meta.env.VITE_TAVUS_DEFAULT_PERSONA_ID,
};

// Feature Flags
export const FEATURE_FLAGS = {
  ENABLE_TAVUS: import.meta.env.VITE_ENABLE_TAVUS !== 'false',
  ENABLE_AUTH: import.meta.env.VITE_ENABLE_AUTH === 'true',
};
