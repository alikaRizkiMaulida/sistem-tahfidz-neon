import { createApiApp } from './_app.mjs';

// Catch-all Vercel Serverless Function untuk seluruh route /api/*
const app = createApiApp();

export default app;
