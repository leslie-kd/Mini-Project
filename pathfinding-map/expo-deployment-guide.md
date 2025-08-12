# Expo Deployment Guide

This guide covers the deployment optimization for the React Native Pathfinding Map application using Expo.

## Prerequisites

- Node.js 18+ installed
- Expo CLI installed globally: `npm install -g @expo/cli`
- EAS CLI installed globally: `npm install -g eas-cli`
- Expo account created at https://expo.dev

## Configuration Files

### 1. app.json Configuration

The app.json has been optimized with:

- Proper iOS and Android platform configurations
- Location permissions for both platforms
- Bundle identifiers and package names
- Asset bundle patterns for optimal loading
- Expo plugins configuration

### 2. EAS Build Configuration (eas.json)

Three build profiles configured:

- **development**: For development builds with debugging
- **preview**: For internal testing (APK for Android)
- **production**: For app store releases

### 3. Metro Configuration (metro.config.js)

Optimized bundling with:

- Asset extension support
- JavaScript minification settings
- Platform-specific resolver configuration

## Platform-Specific Optimizations

### iOS Optimizations

- Location usage descriptions in Info.plist
- Bundle identifier: `com.pathfindingmap.app`
- Tablet support enabled
- Non-exempt encryption configuration

### Android Optimizations

- Location permissions in manifest
- Package name: `com.pathfindingmap.app`
- Adaptive icon configuration
- Edge-to-edge display support

## Performance Optimizations

### 1. Platform Detection

- Automatic platform-specific configurations
- Device performance level detection
- Memory usage monitoring

### 2. Map Optimizations

- OpenStreetMap provider for Android
- Apple Maps for iOS (default)
- Performance-based feature toggling

### 3. Location Services

- Platform-specific timeout settings
- Accuracy level optimization
- Permission handling improvements

## Deployment Commands

### Development Build

```bash
# Start development server
npm start

# Build for development
npm run build:development

# Platform-specific development
npm run ios
npm run android
```

### Preview Build

```bash
# Build preview for testing
npm run build:preview

# Platform-specific preview
npm run build:ios
npm run build:android
```

### Production Build

```bash
# Build for production
npm run build:production

# Submit to app stores
npm run submit:ios
npm run submit:android
```

## Testing on Physical Devices

### 1. Expo Go App

- Install Expo Go from App Store/Play Store
- Scan QR code from `npm start`
- Test core functionality

### 2. Development Build

- Create development build: `npm run build:development`
- Install on device for full feature testing
- Test location services and map functionality

### 3. Preview Build

- Create preview build: `npm run build:preview`
- Distribute to testers via Expo
- Test performance on various devices

## Environment Variables

Create `.env` file in project root:

```
EXPO_PUBLIC_API_BASE_URL=https://your-api-server.com
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-key
```

## Troubleshooting

### Common Issues

1. **Location Permissions**
   - Ensure proper permissions in app.json
   - Test on physical device (simulator limitations)

2. **Map Loading Issues**
   - Check network connectivity
   - Verify OpenStreetMap tile access
   - Test on different devices

3. **Build Failures**
   - Run `npx expo-doctor` to check configuration
   - Update dependencies: `npx expo install --check`
   - Clear cache: `npm run start:clear`

### Performance Issues

1. **Low-End Devices**
   - Performance utils automatically detect device capabilities
   - Features are disabled/optimized based on device performance
   - Memory monitoring prevents crashes

2. **Network Issues**
   - Offline detection and graceful degradation
   - Request retry mechanisms
   - Cached data fallbacks

## Monitoring and Analytics

### Performance Metrics

- Route calculation timing
- Map rendering performance
- Memory usage tracking
- Network request monitoring

### Error Tracking

- Comprehensive error boundaries
- Service-level error handling
- User-friendly error messages
- Debug information in development

## App Store Submission

### iOS App Store

1. Configure signing in EAS
2. Build production version
3. Submit via `npm run submit:ios`
4. Follow Apple review guidelines

### Google Play Store

1. Configure signing in EAS
2. Build production AAB
3. Submit via `npm run submit:android`
4. Follow Google Play policies

## Security Considerations

- Location data handling compliance
- API key protection
- User privacy settings
- Data encryption in transit

## Maintenance

### Regular Updates

- Keep Expo SDK updated
- Monitor dependency security
- Update location service APIs
- Test on new OS versions

### Performance Monitoring

- Track app performance metrics
- Monitor crash reports
- Analyze user feedback
- Optimize based on usage patterns

## Support

For issues related to:

- Expo configuration: https://docs.expo.dev
- React Native Maps: https://github.com/react-native-maps/react-native-maps
- Location services: https://docs.expo.dev/versions/latest/sdk/location/

## Conclusion

The app is now optimized for Expo deployment with:

- ✅ Proper platform configurations
- ✅ Performance optimizations
- ✅ Location service compatibility
- ✅ Build and deployment scripts
- ✅ Error handling and monitoring
- ✅ Cross-platform compatibility

The application is ready for development, testing, and production deployment through Expo's ecosystem.
