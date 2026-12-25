// Point d'entrée unique des Pages Functions pour /api/*
// Toute la logique est dans _lib.js (le préfixe _ exclut ce fichier
// du routage Cloudflare, il n'est pas exposé comme URL).
import { handleRequest } from './_lib.js';

export function onRequest(context) {
  return handleRequest(context.request, context.env);
}
