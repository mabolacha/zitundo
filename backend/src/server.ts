import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import offresRouter from './routes/offres';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Vercel (experimentalServices) routes requests to this service with the
// /_/backend routePrefix still attached to req.url; the local Vite dev proxy
// already strips it before forwarding. Stripping it here too makes the app's
// own routes work the same way regardless of which caller reaches it.
app.use((req, _res, next) => {
  if (req.url.startsWith('/_/backend')) {
    req.url = req.url.slice('/_/backend'.length) || '/';
  }
  next();
});

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Backend is running!' });
});

app.use('/api/offres', offresRouter);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
