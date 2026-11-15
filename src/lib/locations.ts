// Shared country and city data.
//
// These lists used to be copy-pasted into five files (upload, edit, pickup
// locations, personal info, FilterPanel). They drifted, and a city offered in
// one place was missing from another. One source now.
//
// Coordinates are CITY CENTROIDS, for proximity sorting and map pins only.
// They are never the artist's real location: the exact pickup address lives in
// artwork_addresses and is released only after both sides confirm a meeting.
// Nothing here should ever be derived from that address.

export type City = { name: string; lat: number; lon: number }

export const OTHER_CITY = 'Other'

// Hungary and Romania first, the rest alphabetically. A country with no city
// list still works: the form falls back to a free text field.
export const COUNTRIES: string[] = [
  'Hungary',
  'Romania',
  'Albania',
  'Austria',
  'Belgium',
  'Bosnia and Herzegovina',
  'Bulgaria',
  'Croatia',
  'Cyprus',
  'Czechia',
  'Denmark',
  'Estonia',
  'Finland',
  'France',
  'Germany',
  'Greece',
  'Iceland',
  'Ireland',
  'Italy',
  'Kosovo',
  'Latvia',
  'Lithuania',
  'Luxembourg',
  'Malta',
  'Moldova',
  'Montenegro',
  'Netherlands',
  'North Macedonia',
  'Norway',
  'Poland',
  'Portugal',
  'Serbia',
  'Slovakia',
  'Slovenia',
  'Spain',
  'Sweden',
  'Switzerland',
  'Turkey',
  'Ukraine',
  'United Kingdom',
]

// City names for Hungary and Romania are kept EXACTLY as they were, because
// existing artworks already store these strings. Renaming one orphans a row.
export const CITIES: Record<string, City[]> = {
  Hungary: [
    { name: 'Budapest', lat: 47.4979, lon: 19.0402 },
    { name: 'Debrecen', lat: 47.5316, lon: 21.6273 },
    { name: 'Szeged', lat: 46.2530, lon: 20.1414 },
    { name: 'Miskolc', lat: 48.1035, lon: 20.7784 },
    { name: 'Pécs', lat: 46.0727, lon: 18.2323 },
    { name: 'Győr', lat: 47.6875, lon: 17.6504 },
    { name: 'Nyíregyháza', lat: 47.9554, lon: 21.7167 },
    { name: 'Kecskemét', lat: 46.9062, lon: 19.6913 },
    { name: 'Székesfehérvár', lat: 47.1860, lon: 18.4221 },
    { name: 'Szombathely', lat: 47.2307, lon: 16.6218 },
    { name: 'Sopron', lat: 47.6817, lon: 16.5845 },
    { name: 'Eger', lat: 47.9026, lon: 20.3772 },
    { name: 'Veszprém', lat: 47.0933, lon: 17.9115 },
    { name: 'Szentendre', lat: 47.6694, lon: 19.0756 },
  ],
  Romania: [
    { name: 'Bucharest (București)', lat: 44.4268, lon: 26.1025 },
    { name: 'Cluj-Napoca', lat: 46.7712, lon: 23.6236 },
    { name: 'Timișoara', lat: 45.7489, lon: 21.2087 },
    { name: 'Iași', lat: 47.1585, lon: 27.6014 },
    { name: 'Constanța', lat: 44.1598, lon: 28.6348 },
    { name: 'Craiova', lat: 44.3302, lon: 23.7949 },
    { name: 'Brașov', lat: 45.6427, lon: 25.5887 },
    { name: 'Galați', lat: 45.4353, lon: 28.0080 },
    { name: 'Oradea', lat: 47.0465, lon: 21.9189 },
    { name: 'Sibiu', lat: 45.7983, lon: 24.1256 },
    { name: 'Târgu Mureș', lat: 46.5425, lon: 24.5579 },
    { name: 'Reghin (Szászrégen)', lat: 46.7750, lon: 24.7064 },
    { name: 'Arad', lat: 46.1866, lon: 21.3123 },
    { name: 'Baia Mare', lat: 47.6573, lon: 23.5681 },
    { name: 'Sighișoara', lat: 46.2197, lon: 24.7925 },
  ],
  Albania: [
    { name: 'Tirana', lat: 41.3275, lon: 19.8187 },
  ],
  Austria: [
    { name: 'Vienna', lat: 48.2082, lon: 16.3738 },
    { name: 'Graz', lat: 47.0707, lon: 15.4395 },
    { name: 'Linz', lat: 48.3069, lon: 14.2858 },
    { name: 'Salzburg', lat: 47.8095, lon: 13.0550 },
    { name: 'Innsbruck', lat: 47.2692, lon: 11.4041 },
  ],
  Belgium: [
    { name: 'Brussels', lat: 50.8503, lon: 4.3517 },
    { name: 'Antwerp', lat: 51.2194, lon: 4.4025 },
    { name: 'Ghent', lat: 51.0543, lon: 3.7174 },
    { name: 'Bruges', lat: 51.2093, lon: 3.2247 },
  ],
  'Bosnia and Herzegovina': [
    { name: 'Sarajevo', lat: 43.8563, lon: 18.4131 },
    { name: 'Banja Luka', lat: 44.7722, lon: 17.1910 },
    { name: 'Mostar', lat: 43.3438, lon: 17.8078 },
  ],
  Bulgaria: [
    { name: 'Sofia', lat: 42.6977, lon: 23.3219 },
    { name: 'Plovdiv', lat: 42.1354, lon: 24.7453 },
    { name: 'Varna', lat: 43.2141, lon: 27.9147 },
  ],
  Croatia: [
    { name: 'Zagreb', lat: 45.8150, lon: 15.9819 },
    { name: 'Split', lat: 43.5081, lon: 16.4402 },
    { name: 'Rijeka', lat: 45.3271, lon: 14.4422 },
    { name: 'Dubrovnik', lat: 42.6507, lon: 18.0944 },
  ],
  Cyprus: [
    { name: 'Nicosia', lat: 35.1856, lon: 33.3823 },
    { name: 'Limassol', lat: 34.7071, lon: 33.0226 },
  ],
  Czechia: [
    { name: 'Prague', lat: 50.0755, lon: 14.4378 },
    { name: 'Brno', lat: 49.1951, lon: 16.6068 },
    { name: 'Ostrava', lat: 49.8209, lon: 18.2625 },
  ],
  Denmark: [
    { name: 'Copenhagen', lat: 55.6761, lon: 12.5683 },
    { name: 'Aarhus', lat: 56.1629, lon: 10.2039 },
  ],
  Estonia: [
    { name: 'Tallinn', lat: 59.4370, lon: 24.7536 },
    { name: 'Tartu', lat: 58.3780, lon: 26.7290 },
  ],
  Finland: [
    { name: 'Helsinki', lat: 60.1699, lon: 24.9384 },
    { name: 'Tampere', lat: 61.4978, lon: 23.7610 },
  ],
  France: [
    { name: 'Paris', lat: 48.8566, lon: 2.3522 },
    { name: 'Lyon', lat: 45.7640, lon: 4.8357 },
    { name: 'Marseille', lat: 43.2965, lon: 5.3698 },
    { name: 'Toulouse', lat: 43.6047, lon: 1.4442 },
    { name: 'Bordeaux', lat: 44.8378, lon: -0.5792 },
    { name: 'Nice', lat: 43.7102, lon: 7.2620 },
  ],
  Germany: [
    { name: 'Berlin', lat: 52.5200, lon: 13.4050 },
    { name: 'Munich', lat: 48.1351, lon: 11.5820 },
    { name: 'Hamburg', lat: 53.5511, lon: 9.9937 },
    { name: 'Cologne', lat: 50.9375, lon: 6.9603 },
    { name: 'Frankfurt', lat: 50.1109, lon: 8.6821 },
    { name: 'Stuttgart', lat: 48.7758, lon: 9.1829 },
    { name: 'Leipzig', lat: 51.3397, lon: 12.3731 },
    { name: 'Düsseldorf', lat: 51.2277, lon: 6.7735 },
  ],
  Greece: [
    { name: 'Athens', lat: 37.9838, lon: 23.7275 },
    { name: 'Thessaloniki', lat: 40.6401, lon: 22.9444 },
    { name: 'Patras', lat: 38.2466, lon: 21.7346 },
  ],
  Iceland: [
    { name: 'Reykjavík', lat: 64.1466, lon: -21.9426 },
  ],
  Ireland: [
    { name: 'Dublin', lat: 53.3498, lon: -6.2603 },
    { name: 'Cork', lat: 51.8985, lon: -8.4756 },
    { name: 'Galway', lat: 53.2707, lon: -9.0568 },
  ],
  Italy: [
    { name: 'Rome', lat: 41.9028, lon: 12.4964 },
    { name: 'Milan', lat: 45.4642, lon: 9.1900 },
    { name: 'Florence', lat: 43.7696, lon: 11.2558 },
    { name: 'Venice', lat: 45.4408, lon: 12.3155 },
    { name: 'Naples', lat: 40.8518, lon: 14.2681 },
    { name: 'Turin', lat: 45.0703, lon: 7.6869 },
    { name: 'Bologna', lat: 44.4949, lon: 11.3426 },
  ],
  Kosovo: [
    { name: 'Pristina', lat: 42.6629, lon: 21.1655 },
  ],
  Latvia: [
    { name: 'Riga', lat: 56.9496, lon: 24.1052 },
  ],
  Lithuania: [
    { name: 'Vilnius', lat: 54.6872, lon: 25.2797 },
    { name: 'Kaunas', lat: 54.8985, lon: 23.9036 },
  ],
  Luxembourg: [
    { name: 'Luxembourg', lat: 49.6116, lon: 6.1319 },
  ],
  Malta: [
    { name: 'Valletta', lat: 35.8989, lon: 14.5146 },
  ],
  Moldova: [
    { name: 'Chișinău', lat: 47.0105, lon: 28.8638 },
  ],
  Montenegro: [
    { name: 'Podgorica', lat: 42.4304, lon: 19.2594 },
  ],
  Netherlands: [
    { name: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
    { name: 'Rotterdam', lat: 51.9244, lon: 4.4777 },
    { name: 'The Hague', lat: 52.0705, lon: 4.3007 },
    { name: 'Utrecht', lat: 52.0907, lon: 5.1214 },
    { name: 'Eindhoven', lat: 51.4416, lon: 5.4697 },
  ],
  'North Macedonia': [
    { name: 'Skopje', lat: 41.9981, lon: 21.4254 },
  ],
  Norway: [
    { name: 'Oslo', lat: 59.9139, lon: 10.7522 },
    { name: 'Bergen', lat: 60.3913, lon: 5.3221 },
  ],
  Poland: [
    { name: 'Warsaw', lat: 52.2297, lon: 21.0122 },
    { name: 'Kraków', lat: 50.0647, lon: 19.9450 },
    { name: 'Wrocław', lat: 51.1079, lon: 17.0385 },
    { name: 'Gdańsk', lat: 54.3520, lon: 18.6466 },
    { name: 'Poznań', lat: 52.4064, lon: 16.9252 },
  ],
  Portugal: [
    { name: 'Lisbon', lat: 38.7223, lon: -9.1393 },
    { name: 'Porto', lat: 41.1579, lon: -8.6291 },
    { name: 'Faro', lat: 37.0194, lon: -7.9304 },
  ],
  Serbia: [
    { name: 'Belgrade', lat: 44.7866, lon: 20.4489 },
    { name: 'Novi Sad', lat: 45.2671, lon: 19.8335 },
    { name: 'Subotica', lat: 46.1005, lon: 19.6651 },
  ],
  Slovakia: [
    { name: 'Bratislava', lat: 48.1486, lon: 17.1077 },
    { name: 'Košice', lat: 48.7164, lon: 21.2611 },
    { name: 'Žilina', lat: 49.2231, lon: 18.7394 },
  ],
  Slovenia: [
    { name: 'Ljubljana', lat: 46.0569, lon: 14.5058 },
    { name: 'Maribor', lat: 46.5547, lon: 15.6459 },
  ],
  Spain: [
    { name: 'Madrid', lat: 40.4168, lon: -3.7038 },
    { name: 'Barcelona', lat: 41.3874, lon: 2.1686 },
    { name: 'Valencia', lat: 39.4699, lon: -0.3763 },
    { name: 'Seville', lat: 37.3891, lon: -5.9845 },
    { name: 'Bilbao', lat: 43.2630, lon: -2.9350 },
    { name: 'Málaga', lat: 36.7213, lon: -4.4214 },
  ],
  Sweden: [
    { name: 'Stockholm', lat: 59.3293, lon: 18.0686 },
    { name: 'Gothenburg', lat: 57.7089, lon: 11.9746 },
    { name: 'Malmö', lat: 55.6050, lon: 13.0038 },
  ],
  Switzerland: [
    { name: 'Zurich', lat: 47.3769, lon: 8.5417 },
    { name: 'Geneva', lat: 46.2044, lon: 6.1432 },
    { name: 'Basel', lat: 47.5596, lon: 7.5886 },
    { name: 'Bern', lat: 46.9480, lon: 7.4474 },
  ],
  Turkey: [
    { name: 'Istanbul', lat: 41.0082, lon: 28.9784 },
    { name: 'Ankara', lat: 39.9334, lon: 32.8597 },
    { name: 'Izmir', lat: 38.4237, lon: 27.1428 },
  ],
  Ukraine: [
    { name: 'Kyiv', lat: 50.4501, lon: 30.5234 },
    { name: 'Lviv', lat: 49.8397, lon: 24.0297 },
    { name: 'Odesa', lat: 46.4825, lon: 30.7233 },
  ],
  'United Kingdom': [
    { name: 'London', lat: 51.5074, lon: -0.1278 },
    { name: 'Manchester', lat: 53.4808, lon: -2.2426 },
    { name: 'Birmingham', lat: 52.4862, lon: -1.8904 },
    { name: 'Glasgow', lat: 55.8642, lon: -4.2518 },
    { name: 'Edinburgh', lat: 55.9533, lon: -3.1883 },
    { name: 'Bristol', lat: 51.4545, lon: -2.5879 },
  ],
}

/** Does this country have a curated city list, or should we ask for free text? */
export function hasCityList(country: string): boolean {
  return (CITIES[country]?.length ?? 0) > 0
}

/** Dropdown options for a country, with Other last. Empty if there is no list. */
export function cityNames(country: string): string[] {
  const list = CITIES[country]
  if (!list || list.length === 0) return []
  return [...list.map(c => c.name), OTHER_CITY]
}

export function findCity(country: string, name: string): City | undefined {
  return CITIES[country]?.find(c => c.name === name)
}

/** Great-circle distance in km. Used for proximity sorting, never for an address. */
export function distanceKm(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number }
): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2)
  return 2 * R * Math.asin(Math.sqrt(h))
}
