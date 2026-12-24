/** Longitude and latitude of the airport planes use for each city, with its code. Toronto and Mississauga share Pearson. */
export const airports: Record<string, { lon: number; lat: number }> = {
  Atlanta: { lon: -84.428, lat: 33.637 }, // ATL
  Calgary: { lon: -114.02, lat: 51.114 }, // YYC
  Chicago: { lon: -87.905, lat: 41.978 }, // ORD
  Dallas: { lon: -97.038, lat: 32.897 }, // DFW
  Denver: { lon: -104.673, lat: 39.862 }, // DEN
  Edmonton: { lon: -113.58, lat: 53.31 }, // YEG
  Halifax: { lon: -63.509, lat: 44.881 }, // YHZ
  Houston: { lon: -95.341, lat: 29.984 }, // IAH
  "Kansas City": { lon: -94.714, lat: 39.298 }, // MCI
  "Los Angeles": { lon: -118.408, lat: 33.943 }, // LAX
  Miami: { lon: -80.291, lat: 25.793 }, // MIA
  Mississauga: { lon: -79.631, lat: 43.677 }, // YYZ
  Montreal: { lon: -73.741, lat: 45.471 }, // YUL
  "New Orleans": { lon: -90.258, lat: 29.993 }, // MSY
  "New York": { lon: -73.779, lat: 40.64 }, // JFK
  "San Francisco": { lon: -122.375, lat: 37.619 }, // SFO
  Seattle: { lon: -122.309, lat: 47.449 }, // SEA
  Toronto: { lon: -79.631, lat: 43.677 }, // YYZ
  Vancouver: { lon: -123.184, lat: 49.195 }, // YVR
  Winnipeg: { lon: -97.24, lat: 49.91 }, // YWG
};
