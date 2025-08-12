/**
 * Expo Environment Check Script
 *
 * This script checks if the Expo environment variables are properly set up.
 */

console.log('🔍 Checking Expo environment variables...');

// Check backend URL
const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
console.log(`📡 EXPO_PUBLIC_BACKEND_URL: ${backendUrl || 'Not set'}`);

if (!backendUrl) {
  console.error(
    '❌ EXPO_PUBLIC_BACKEND_URL is not set. Please set it in .env file.'
  );
} else {
  console.log('✅ EXPO_PUBLIC_BACKEND_URL is set.');

  // Parse the URL to check if it's valid
  try {
    const url = new URL(backendUrl);
    console.log(`   - Protocol: ${url.protocol}`);
    console.log(`   - Hostname: ${url.hostname}`);
    console.log(`   - Port: ${url.port}`);
    console.log('✅ Backend URL is valid.');
  } catch (error) {
    console.error('❌ Backend URL is not valid:', error.message);
  }
}

// Check OpenRouteService API key
const apiKey = process.env.EXPO_PUBLIC_OPENROUTE_API_KEY;
console.log(
  `🔑 EXPO_PUBLIC_OPENROUTE_API_KEY: ${apiKey ? '********' : 'Not set'}`
);

if (!apiKey) {
  console.error(
    '❌ EXPO_PUBLIC_OPENROUTE_API_KEY is not set. Please set it in .env file.'
  );
} else {
  console.log('✅ EXPO_PUBLIC_OPENROUTE_API_KEY is set.');
}

console.log('\n📱 Expo app is ready to run!');
console.log(
  '   Run the following command to start the Expo development server:'
);
console.log('   npx expo start');
