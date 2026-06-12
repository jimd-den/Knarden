// expo-sqlite on web ships a wasm build; Metro must treat .wasm as an asset
// and the dev server must send COOP/COEP headers for SharedArrayBuffer.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

// drizzle bundled migrations import .sql source files
config.resolver.sourceExts.push('sql');

config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  return middleware(req, res, next);
};

module.exports = config;
