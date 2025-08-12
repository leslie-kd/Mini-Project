/**
 * Expo Deployment Validation Script
 *
 * This script validates the Expo deployment configuration.
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating Expo deployment configuration...');

// Check if app.json exists
const appJsonPath = path.join(__dirname, 'app.json');
if (!fs.existsSync(appJsonPath)) {
  console.error(
    '❌ app.json not found. Please make sure you are in the correct directory.'
  );
  process.exit(1);
}

// Read app.json
let appJson;
try {
  appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  console.log('✅ app.json loaded successfully.');
} catch (error) {
  console.error('❌ Error parsing app.json:', error.message);
  process.exit(1);
}

// Validate app.json structure
if (!appJson.expo) {
  console.error('❌ Invalid app.json: Missing "expo" property.');
  process.exit(1);
}

console.log('📱 Expo configuration:');
console.log(`   - Name: ${appJson.expo.name || 'Not set'}`);
console.log(`   - Slug: ${appJson.expo.slug || 'Not set'}`);
console.log(`   - Version: ${appJson.expo.version || 'Not set'}`);
console.log(
  `   - Platforms: ${appJson.expo.platforms ? appJson.expo.platforms.join(', ') : 'Not set'}`
);

// Check iOS configuration
if (appJson.expo.ios) {
  console.log('✅ iOS configuration found.');
  console.log(
    `   - Bundle Identifier: ${appJson.expo.ios.bundleIdentifier || 'Not set'}`
  );

  // Check location permissions
  const hasLocationPermissions =
    appJson.expo.ios.infoPlist &&
    (appJson.expo.ios.infoPlist.NSLocationWhenInUseUsageDescription ||
      appJson.expo.ios.infoPlist.NSLocationAlwaysAndWhenInUseUsageDescription);

  if (hasLocationPermissions) {
    console.log('✅ iOS location permissions configured.');
  } else {
    console.warn('⚠️ iOS location permissions not configured.');
  }
} else {
  console.warn('⚠️ iOS configuration not found.');
}

// Check Android configuration
if (appJson.expo.android) {
  console.log('✅ Android configuration found.');
  console.log(`   - Package: ${appJson.expo.android.package || 'Not set'}`);

  // Check location permissions
  const hasLocationPermissions =
    appJson.expo.android.permissions &&
    (appJson.expo.android.permissions.includes('ACCESS_FINE_LOCATION') ||
      appJson.expo.android.permissions.includes('ACCESS_COARSE_LOCATION'));

  if (hasLocationPermissions) {
    console.log('✅ Android location permissions configured.');
  } else {
    console.warn('⚠️ Android location permissions not configured.');
  }

  // Check Google Maps API key
  const hasGoogleMapsApiKey =
    appJson.expo.android.config &&
    appJson.expo.android.config.googleMaps &&
    appJson.expo.android.config.googleMaps.apiKey &&
    appJson.expo.android.config.googleMaps.apiKey !==
      'YOUR_GOOGLE_MAPS_API_KEY_HERE';

  if (hasGoogleMapsApiKey) {
    console.log('✅ Google Maps API key configured.');
  } else {
    console.warn(
      '⚠️ Google Maps API key not configured or using default value.'
    );
  }
} else {
  console.warn('⚠️ Android configuration not found.');
}

// Check plugins
if (appJson.expo.plugins && appJson.expo.plugins.length > 0) {
  console.log('✅ Expo plugins configured.');

  // Check for expo-location plugin
  const hasLocationPlugin = appJson.expo.plugins.some(
    plugin => Array.isArray(plugin) && plugin[0] === 'expo-location'
  );

  if (hasLocationPlugin) {
    console.log('✅ expo-location plugin configured.');
  } else {
    console.warn('⚠️ expo-location plugin not configured.');
  }
} else {
  console.warn('⚠️ No Expo plugins configured.');
}

console.log('\n📱 Expo deployment validation complete!');
console.log(
  '   Run the following command to start the Expo development server:'
);
console.log('   npx expo start');
