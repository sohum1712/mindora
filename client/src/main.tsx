import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById("root")!).render(<App />);

// After a new deployment an open tab may ask for page files that no longer exist: reload once to get the new ones.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("mindora:reloaded") || 0);
  if (Date.now() - last < 10_000) return;
  event.preventDefault();
  sessionStorage.setItem("mindora:reloaded", String(Date.now()));
  window.location.reload();
});
