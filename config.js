// Address of the Cloudflare Worker that holds the API key and talks to the AI model API (see worker/).
// The chat page sends POST requests to `${WORKER_URL}/chat`. Leave empty to show the chat as unavailable
// (students can still use practice mode). The address includes the Cloudflare account's workers.dev
// subdomain; README "Rename the chatbot server address" explains how to change it.
export const WORKER_URL = 'https://evolve-ai-chat.salhemamalik29.workers.dev';
