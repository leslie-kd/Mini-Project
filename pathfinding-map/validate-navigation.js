/**
 * Navigation Validation Script
 *
 * This script validates the React Navigation setup.
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating React Navigation setup...');

// Check if package.json exists
const packageJsonPath = path.join(__dirname, 'package.json');
if (!fs.existsSync(packageJsonPath)) {
  console.error(
    '❌ package.json not found. Please make sure you are in the correct directory.'
  );
  process.exit(1);
}

// Read package.json
let packageJson;
try {
  packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  console.log('✅ package.json loaded successfully.');
} catch (error) {
  console.error('❌ Error parsing package.json:', error.message);
  process.exit(1);
}

// Check React Navigation dependencies
const dependencies = packageJson.dependencies || {};
const hasReactNavigation = dependencies['@react-navigation/native'];
const hasBottomTabs = dependencies['@react-navigation/bottom-tabs'];
const hasReactNativeMaps = dependencies['react-native-maps'];
const hasExpoLocation = dependencies['expo-location'];

if (hasReactNavigation) {
  console.log(
    `✅ @react-navigation/native found: ${dependencies['@react-navigation/native']}`
  );
} else {
  console.error('❌ @react-navigation/native not found in dependencies.');
}

if (hasBottomTabs) {
  console.log(
    `✅ @react-navigation/bottom-tabs found: ${dependencies['@react-navigation/bottom-tabs']}`
  );
} else {
  console.error('❌ @react-navigation/bottom-tabs not found in dependencies.');
}

if (hasReactNativeMaps) {
  console.log(
    `✅ react-native-maps found: ${dependencies['react-native-maps']}`
  );
} else {
  console.error('❌ react-native-maps not found in dependencies.');
}

if (hasExpoLocation) {
  console.log(`✅ expo-location found: ${dependencies['expo-location']}`);
} else {
  console.error('❌ expo-location not found in dependencies.');
}

// Check for required navigation files
const srcDir = path.join(__dirname, 'src');
const screensDir = path.join(srcDir, 'screens');
const componentsDir = path.join(srcDir, 'components');
const contextsDir = path.join(srcDir, 'contexts');

if (fs.existsSync(screensDir)) {
  console.log('✅ src/screens directory found.');
} else {
  console.warn('⚠️ src/screens directory not found.');
}

if (fs.existsSync(componentsDir)) {
  console.log('✅ src/components directory found.');
} else {
  console.warn('⚠️ src/components directory not found.');
}

if (fs.existsSync(contextsDir)) {
  console.log('✅ src/contexts directory found.');
} else {
  console.warn('⚠️ src/contexts directory not found.');
}

// Check for RouteContext
const routeContextPath = path.join(contextsDir, 'RouteContext.js');
if (fs.existsSync(routeContextPath)) {
  console.log('✅ RouteContext.js found.');
} else {
  console.warn('⚠️ RouteContext.js not found.');
}

// Check for TripContext
const tripContextPath = path.join(contextsDir, 'TripContext.js');
if (fs.existsSync(tripContextPath)) {
  console.log('✅ TripContext.js found.');
} else {
  console.warn('⚠️ TripContext.js not found.');
}

console.log('\n📱 Navigation validation complete!');
console.log(
  '   Run the following command to start the Expo development server:'
);
console.log('   npx expo start');
