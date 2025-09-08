export interface LocationData {
  id: string;
  name: string;
  state?: string;
  country: string;
  type: 'city' | 'state' | 'country' | 'district' | 'village';
  coordinates: {
    lat: number;
    lng: number;
  };
  airQuality: {
    aqi: number;
    status: 'good' | 'moderate' | 'unhealthy' | 'very-unhealthy' | 'hazardous';
    pm25: number;
    pm10: number;
    co2: number;
    ozone: number;
    lastUpdated: string;
  };
}

export const locationDatabase: LocationData[] = [
  // Indian Cities
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    type: 'city',
    coordinates: { lat: 19.0760, lng: 72.8777 },
    airQuality: {
      aqi: 113,
      status: 'unhealthy',
      pm25: 68,
      pm10: 99,
      co2: 468,
      ozone: 100,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'delhi',
    name: 'Delhi',
    state: 'Delhi',
    country: 'India',
    type: 'city',
    coordinates: { lat: 28.6139, lng: 77.2090 },
    airQuality: {
      aqi: 180,
      status: 'very-unhealthy',
      pm25: 95,
      pm10: 145,
      co2: 520,
      ozone: 125,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'bangalore',
    name: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    type: 'city',
    coordinates: { lat: 12.9716, lng: 77.5946 },
    airQuality: {
      aqi: 90,
      status: 'moderate',
      pm25: 42,
      pm10: 65,
      co2: 398,
      ozone: 78,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    type: 'city',
    coordinates: { lat: 13.0827, lng: 80.2707 },
    airQuality: {
      aqi: 105,
      status: 'unhealthy',
      pm25: 58,
      pm10: 82,
      co2: 445,
      ozone: 92,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
    type: 'city',
    coordinates: { lat: 22.5726, lng: 88.3639 },
    airQuality: {
      aqi: 125,
      status: 'unhealthy',
      pm25: 72,
      pm10: 105,
      co2: 485,
      ozone: 108,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    type: 'city',
    coordinates: { lat: 18.5204, lng: 73.8567 },
    airQuality: {
      aqi: 98,
      status: 'moderate',
      pm25: 48,
      pm10: 72,
      co2: 412,
      ozone: 85,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    type: 'city',
    coordinates: { lat: 17.3850, lng: 78.4867 },
    airQuality: {
      aqi: 102,
      status: 'unhealthy',
      pm25: 55,
      pm10: 78,
      co2: 435,
      ozone: 88,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    type: 'city',
    coordinates: { lat: 23.0225, lng: 72.5714 },
    airQuality: {
      aqi: 142,
      status: 'unhealthy',
      pm25: 78,
      pm10: 118,
      co2: 498,
      ozone: 115,
      lastUpdated: new Date().toISOString()
    }
  },

  // Indian States
  {
    id: 'maharashtra',
    name: 'Maharashtra',
    country: 'India',
    type: 'state',
    coordinates: { lat: 19.7515, lng: 75.7139 },
    airQuality: {
      aqi: 108,
      status: 'unhealthy',
      pm25: 62,
      pm10: 88,
      co2: 452,
      ozone: 95,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'karnataka',
    name: 'Karnataka',
    country: 'India',
    type: 'state',
    coordinates: { lat: 15.3173, lng: 75.7139 },
    airQuality: {
      aqi: 85,
      status: 'moderate',
      pm25: 38,
      pm10: 62,
      co2: 385,
      ozone: 72,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'tamilnadu',
    name: 'Tamil Nadu',
    country: 'India',
    type: 'state',
    coordinates: { lat: 11.1271, lng: 78.6569 },
    airQuality: {
      aqi: 95,
      status: 'moderate',
      pm25: 45,
      pm10: 68,
      co2: 405,
      ozone: 82,
      lastUpdated: new Date().toISOString()
    }
  },

  // World Cities
  {
    id: 'newyork',
    name: 'New York',
    country: 'USA',
    type: 'city',
    coordinates: { lat: 40.7128, lng: -74.0060 },
    airQuality: {
      aqi: 45,
      status: 'good',
      pm25: 22,
      pm10: 35,
      co2: 365,
      ozone: 58,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'london',
    name: 'London',
    country: 'UK',
    type: 'city',
    coordinates: { lat: 51.5074, lng: -0.1278 },
    airQuality: {
      aqi: 55,
      status: 'moderate',
      pm25: 28,
      pm10: 42,
      co2: 378,
      ozone: 65,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    type: 'city',
    coordinates: { lat: 35.6762, lng: 139.6503 },
    airQuality: {
      aqi: 48,
      status: 'good',
      pm25: 24,
      pm10: 38,
      co2: 372,
      ozone: 62,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    type: 'city',
    coordinates: { lat: 48.8566, lng: 2.3522 },
    airQuality: {
      aqi: 73,
      status: 'moderate',
      pm25: 35,
      pm10: 52,
      co2: 395,
      ozone: 75,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'berlin',
    name: 'Berlin',
    country: 'Germany',
    type: 'city',
    coordinates: { lat: 52.5200, lng: 13.4050 },
    airQuality: {
      aqi: 86,
      status: 'moderate',
      pm25: 41,
      pm10: 58,
      co2: 402,
      ozone: 78,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'beijing',
    name: 'Beijing',
    country: 'China',
    type: 'city',
    coordinates: { lat: 39.9042, lng: 116.4074 },
    airQuality: {
      aqi: 227,
      status: 'hazardous',
      pm25: 145,
      pm10: 198,
      co2: 585,
      ozone: 165,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'sydney',
    name: 'Sydney',
    country: 'Australia',
    type: 'city',
    coordinates: { lat: -33.8688, lng: 151.2093 },
    airQuality: {
      aqi: 244,
      status: 'hazardous',
      pm25: 152,
      pm10: 205,
      co2: 595,
      ozone: 172,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'toronto',
    name: 'Toronto',
    country: 'Canada',
    type: 'city',
    coordinates: { lat: 43.6532, lng: -79.3832 },
    airQuality: {
      aqi: 50,
      status: 'good',
      pm25: 25,
      pm10: 38,
      co2: 368,
      ozone: 60,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'moscow',
    name: 'Moscow',
    country: 'Russia',
    type: 'city',
    coordinates: { lat: 55.7558, lng: 37.6176 },
    airQuality: {
      aqi: 192,
      status: 'very-unhealthy',
      pm25: 118,
      pm10: 165,
      co2: 545,
      ozone: 142,
      lastUpdated: new Date().toISOString()
    }
  },
  {
    id: 'saopaulo',
    name: 'São Paulo',
    country: 'Brazil',
    type: 'city',
    coordinates: { lat: -23.5505, lng: -46.6333 },
    airQuality: {
      aqi: 214,
      status: 'hazardous',
      pm25: 135,
      pm10: 185,
      co2: 568,
      ozone: 155,
      lastUpdated: new Date().toISOString()
    }
  }
];

export const searchLocations = (query: string, limit: number = 10): LocationData[] => {
  if (!query || query.length < 2) return [];
  
  const searchTerm = query.toLowerCase().trim();
  
  return locationDatabase
    .filter(location => {
      const nameMatch = location.name.toLowerCase().includes(searchTerm);
      const stateMatch = location.state?.toLowerCase().includes(searchTerm);
      const countryMatch = location.country.toLowerCase().includes(searchTerm);
      return nameMatch || stateMatch || countryMatch;
    })
    .sort((a, b) => {
      // Prioritize exact matches at the beginning
      const aNameStart = a.name.toLowerCase().startsWith(searchTerm);
      const bNameStart = b.name.toLowerCase().startsWith(searchTerm);
      
      if (aNameStart && !bNameStart) return -1;
      if (!aNameStart && bNameStart) return 1;
      
      // Then prioritize cities over states/countries
      if (a.type === 'city' && b.type !== 'city') return -1;
      if (a.type !== 'city' && b.type === 'city') return 1;
      
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);
};

export const getLocationById = (id: string): LocationData | undefined => {
  return locationDatabase.find(location => location.id === id);
};