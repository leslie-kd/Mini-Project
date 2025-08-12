const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for additional asset extensions if needed
config.resolver.assetExts.push(
  // Add any additional asset extensions your app uses
  'db',
  'mp3',
  'ttf',
  'obj',
  'png',
  'jpg'
);

// Optimize for production builds
config.transformer.minifierConfig = {
  // Optimize JavaScript minification
  mangle: {
    keep_fnames: true,
  },
  output: {
    ascii_only: true,
    quote_keys: true,
    wrap_iife: true,
  },
  sourceMap: {
    includeSources: false,
  },
  compress: {
    drop_console: false, // Keep console logs for debugging
  },
};

// Configure resolver for better module resolution
config.resolver.platforms = ['native', 'ios', 'android', 'web'];

module.exports = config;
