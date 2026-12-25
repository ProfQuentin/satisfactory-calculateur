// Point d'entrée unique des Pages Functions pour /api/*
// Toute la logique est dans _lib.js (le préfixe _ exclut ce fichier
// du routage Cloudflare, il n'est pas exposé comme URL).
import { handleRequest } from './_lib.js';

export function onRequest(context) {
  // context entier transmis : /api/news s'en sert pour le cache (waitUntil).
  return handleRequest(context.request, context.env, context);
}
