const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Expo's default config detects the npm workspace and watches packages/shared.
const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './global.css' });
