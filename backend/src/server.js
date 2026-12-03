import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ensureDefaultAdmin } from './utils/ensureAdmin.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable is missing.');
    }

    await connectDB(process.env.MONGO_URI);
    await ensureDefaultAdmin();

    app.listen(PORT, () => {
      console.log(`Backend server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
