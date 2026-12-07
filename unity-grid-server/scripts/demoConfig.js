import "dotenv/config";

// Demo data lives in a separate database and the server only binds to loopback.
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required to start the demo.");
const uri = new URL(process.env.MONGODB_URI);
if (!["mongodb:", "mongodb+srv:"].includes(uri.protocol)) throw new Error("Invalid MongoDB URI.");
uri.pathname = "/unitygrid_isolated_demo";
process.env.MONGODB_URI = uri.toString();
process.env.UNITYGRID_DEMO_MODE = "true";
process.env.NODE_ENV = "development";
process.env.PORT = "5001";
process.env.CLIENT_URL = "http://127.0.0.1:5174";
process.env.BETTER_AUTH_URL = "http://127.0.0.1:5001";
delete process.env.GOOGLE_CLIENT_ID;
delete process.env.GOOGLE_CLIENT_SECRET;
