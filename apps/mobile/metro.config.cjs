const { getDefaultConfig } = require('expo/metro-config');

// Expo detects pnpm workspaces; no manual resolution aliases or hoisting hacks.
module.exports = getDefaultConfig(__dirname);
