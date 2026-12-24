// The Tavus API key lives on the server only; the browser talks to our backend proxy.
export const TAVUS_CONFIG = {
  REPLICA_ID: import.meta.env.VITE_TAVUS_REPLICA_ID,
  DEFAULT_PERSONA_ID: import.meta.env.VITE_TAVUS_DEFAULT_PERSONA_ID,
};
