import cors from 'cors';

export const corsMiddleware = cors({
  origin: true, // Allow all origins (widget is embedded on client sites)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-API-Key', 'Authorization'],
  credentials: false,
  maxAge: 86400,
});
