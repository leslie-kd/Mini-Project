export const requestForegroundPermissionsAsync = jest.fn(() =>
  Promise.resolve({ status: 'granted' })
);

export const getForegroundPermissionsAsync = jest.fn(() =>
  Promise.resolve({ status: 'granted' })
);

export const getCurrentPositionAsync = jest.fn(() =>
  Promise.resolve({
    coords: {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 10,
    },
    timestamp: Date.now(),
  })
);

export const geocodeAsync = jest.fn(() =>
  Promise.resolve([
    {
      latitude: 37.7749,
      longitude: -122.4194,
    },
  ])
);

export const reverseGeocodeAsync = jest.fn(() =>
  Promise.resolve([
    {
      streetNumber: '123',
      street: 'Main St',
      city: 'San Francisco',
      region: 'CA',
      postalCode: '94102',
      country: 'USA',
    },
  ])
);

export const Accuracy = {
  Lowest: 1,
  Low: 2,
  Balanced: 3,
  High: 4,
  Highest: 5,
  BestForNavigation: 6,
};
