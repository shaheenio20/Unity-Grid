// The demo frontend uses a different hostname and backend port so browser
// authentication cookies do not overwrite the main localhost session.
process.env.VITE_API_URL = "http://127.0.0.1:5001";
process.env.VITE_DEMO_MODE = "true";
await import("../node_modules/vite/bin/vite.js");
