export const STARTER_PAIRS = [
  {
    id: 'mission-oakland',
    label: 'Mission ↔ Oakland',
    a: {
      lat: 37.7599,
      lng: -122.4148,
      name: 'Mission District, SF',
    },
    b: {
      lat: 37.8044,
      lng: -122.2712,
      name: 'Downtown Oakland',
    },
  },
  {
    id: 'soma-marina',
    label: 'SoMa ↔ Marina',
    a: {
      lat: 37.7785,
      lng: -122.4056,
      name: 'SoMa, SF',
    },
    b: {
      lat: 37.8015,
      lng: -122.4368,
      name: 'Marina District, SF',
    },
  },
];

export const PLACE_TYPE_OPTIONS = [
  { id: 'coffee', label: 'Coffee', includedPrimaryTypes: ['cafe', 'coffee_shop'] },
  { id: 'food', label: 'Food', includedPrimaryTypes: ['restaurant', 'cafe'] },
  { id: 'drinks', label: 'Drinks', includedPrimaryTypes: ['bar'] },
  { id: 'outdoors', label: 'Parks', includedPrimaryTypes: ['park'] },
];

export const TRAVEL_MODE_OPTIONS = [
  { id: 'DRIVE', label: 'Drive' },
  { id: 'BICYCLE', label: 'Bike' },
  { id: 'WALK', label: 'Walk' },
];
