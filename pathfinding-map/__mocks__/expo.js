const expo = jest.genMockFromModule('expo');

// Mock any specific Expo APIs here
expo.Linking = {
  makeUrl: jest.fn(),
  openURL: jest.fn(),
  canOpenURL: jest.fn(),
  openSettings: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
};

module.exports = expo;
