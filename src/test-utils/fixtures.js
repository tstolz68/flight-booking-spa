// Sample API responses for front-end tests, shaped like the real Express API's output.

export const AIRPORTS = [
  { code: 'DEN', city: 'Denver, CO' },
  { code: 'LAS', city: 'Las Vegas, NV' },
  { code: 'LAX', city: 'Los Angeles, CA' },
  { code: 'OAK', city: 'Oakland, CA' },
  { code: 'PHX', city: 'Phoenix, AZ' },
  { code: 'SMF', city: 'Sacramento, CA' },
];

export const ROUTE = {
  origin: { code: 'SMF', city: 'Sacramento, CA' },
  destination: { code: 'LAS', city: 'Las Vegas, NV' },
};

function fares(basePrice) {
  return [
    { id: 'basic', name: 'Basic', perks: ['1 personal item'], price: basePrice },
    { id: 'standard', name: 'Standard', perks: ['1 carry-on bag'], price: Math.round(basePrice * 1.35) },
    { id: 'flexible', name: 'Flexible', perks: ['Fully refundable'], price: Math.round(basePrice * 1.8) },
  ];
}

function flight(id, departTime, arriveTime, { stops = 0, durationMinutes = 85, basePrice = 89 } = {}) {
  return {
    id,
    flightNumber: String(1200 + id),
    from: 'SMF',
    to: 'LAS',
    departTime,
    arriveTime,
    arrivesNextDay: false,
    durationMinutes,
    stops,
    fares: fares(basePrice),
  };
}

export const FLIGHTS = [
  flight(1, '06:15', '07:40'),
  flight(2, '09:40', '11:05', { basePrice: 126 }),
  flight(3, '13:05', '15:45', { stops: 1, durationMinutes: 160, basePrice: 104 }),
  flight(4, '17:30', '18:55', { basePrice: 141 }),
  flight(5, '20:55', '22:20', { basePrice: 119 }),
];
