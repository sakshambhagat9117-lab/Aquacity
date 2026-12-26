/**
 * Simplified illustrative India mainland boundary polygon ([lng, lat])
 * for the 3D Topographic Water Stress & Municipal Atlas (WebGL Three.js).
 */
export const INDIA_MAINLAND_POLY: Array<[number, number]> = [
  [68.18, 23.65], // Kutch West
  [68.95, 22.25], // Dwarka
  [70.12, 20.85], // Somnath / Veraval
  [72.18, 21.65], // Gulf of Khambhat
  [72.75, 19.05], // Mumbai Coast
  [73.32, 16.95], // Ratnagiri
  [74.12, 14.82], // Karwar
  [74.85, 12.87], // Mangaluru
  [76.25, 9.95],  // Kochi
  [77.54, 8.08],  // Kanyakumari
  [78.95, 9.28],  // Rameswaram
  [79.85, 11.93], // Puducherry
  [80.28, 13.08], // Chennai
  [80.18, 15.85], // Ongole
  [82.25, 16.98], // Kakinada
  [83.32, 17.72], // Visakhapatnam
  [85.85, 19.8],  // Puri
  [87.05, 21.48], // Balasore
  [88.35, 21.65], // Sagar / Sundarbans
  [88.95, 22.95], // West Bengal East
  [88.15, 25.15], // Malda
  [88.12, 26.65], // Siliguri Corridor
  [89.85, 26.75], // Cooch Behar / Assam West
  [91.75, 26.15], // Guwahati / Meghalaya North
  [92.85, 25.15], // Silchar
  [92.95, 22.85], // Mizoram South
  [93.95, 24.75], // Manipur
  [95.25, 26.85], // Nagaland / Upper Assam
  [97.35, 28.15], // Arunachal East
  [95.15, 29.15], // Arunachal North
  [92.15, 27.95], // Tawang / Bhutan Border
  [88.65, 27.95], // Sikkim North
  [88.05, 27.15], // Darjeeling West
  [85.15, 26.65], // Bihar North
  [81.15, 28.65], // UP / Nepal Border
  [79.05, 30.85], // Uttarakhand North
  [78.45, 32.55], // Himachal / Spiti
  [79.45, 34.45], // Ladakh East
  [77.55, 35.65], // Ladakh North
  [74.65, 36.85], // Gilgit / Northern Crown
  [73.15, 34.35], // Kashmir West
  [74.15, 32.75], // Jammu
  [73.85, 30.25], // Punjab West
  [70.55, 27.95], // Thar / Jaisalmer West
  [69.55, 26.85], // Rajasthan West
  [70.95, 24.65], // Rann North
  [68.45, 24.15], // Lakhpat
];

export interface IndiaWaterHotspot {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  stressIndex: number; // 0-100
  demandMld: number;
  isPrimaryDemo?: boolean;
  summary: string;
}

export const INDIA_WATER_HOTSPOTS: IndiaWaterHotspot[] = [
  {
    id: 'IND-BUTIBORI',
    name: 'Butibori / Nagpur',
    state: 'Maharashtra (PS-1.2 Pilot)',
    lat: 20.922,
    lng: 78.997,
    stressIndex: 64,
    demandMld: 12.15,
    isPrimaryDemo: true,
    summary: 'Live AquaCity AI Municipal Pilot • 6 supply zones & 4 reservoirs',
  },
  {
    id: 'IND-DELHI',
    name: 'Delhi NCR',
    state: 'Delhi / NCR',
    lat: 28.6139,
    lng: 77.209,
    stressIndex: 92,
    demandMld: 4540,
    summary: 'High thermal + urban peak demand benchmark (Demo context)',
  },
  {
    id: 'IND-MUMBAI',
    name: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.076,
    lng: 72.8777,
    stressIndex: 68,
    demandMld: 3950,
    summary: 'Coastal monsoon reservoir buffer benchmark (Demo context)',
  },
  {
    id: 'IND-BENGALURU',
    name: 'Bengaluru',
    state: 'Karnataka',
    lat: 12.9716,
    lng: 77.5946,
    stressIndex: 86,
    demandMld: 2150,
    summary: 'Deccan plateau groundwater + Cauvery pumping load',
  },
  {
    id: 'IND-HYD',
    name: 'Hyderabad',
    state: 'Telangana',
    lat: 17.385,
    lng: 78.4867,
    stressIndex: 74,
    demandMld: 2040,
    summary: 'Godavari-Krishna trunk grid management benchmark',
  },
  {
    id: 'IND-CHENNAI',
    name: 'Chennai',
    state: 'Tamil Nadu',
    lat: 13.0827,
    lng: 80.2707,
    stressIndex: 81,
    demandMld: 1200,
    summary: 'Coastal reservoir + desalination balancing profile',
  },
  {
    id: 'IND-KOLKATA',
    name: 'Kolkata',
    state: 'West Bengal',
    lat: 22.5726,
    lng: 88.3639,
    stressIndex: 52,
    demandMld: 1850,
    summary: 'Hooghly river intake & NRW metering benchmark',
  },
  {
    id: 'IND-AHMEDABAD',
    name: 'Ahmedabad',
    state: 'Gujarat',
    lat: 23.0225,
    lng: 72.5714,
    stressIndex: 83,
    demandMld: 1580,
    summary: 'Sabarmati & Narmada canal bulk supply balancing',
  },
  {
    id: 'IND-PUNE',
    name: 'Pune',
    state: 'Maharashtra',
    lat: 18.5204,
    lng: 73.8567,
    stressIndex: 71,
    demandMld: 1620,
    summary: 'Khadakwasla basin urban expansion demand profile',
  },
  {
    id: 'IND-SURAT',
    name: 'Surat',
    state: 'Gujarat',
    lat: 21.1702,
    lng: 72.8311,
    stressIndex: 66,
    demandMld: 1490,
    summary: 'Tapi barrage & textile industrial corridor supply',
  },
  {
    id: 'IND-JAIPUR',
    name: 'Jaipur',
    state: 'Rajasthan',
    lat: 26.9124,
    lng: 75.7873,
    stressIndex: 89,
    demandMld: 620,
    summary: 'Arid-zone summer allocation & leakage optimization benchmark',
  },
  {
    id: 'IND-LUCKNOW',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    lat: 26.8467,
    lng: 80.9462,
    stressIndex: 77,
    demandMld: 940,
    summary: 'Gomti intake & zonal distribution pressure control',
  },
  {
    id: 'IND-BHOPAL',
    name: 'Bhopal',
    state: 'Madhya Pradesh',
    lat: 23.2599,
    lng: 77.4126,
    stressIndex: 61,
    demandMld: 510,
    summary: 'Upper Lake & Kolar reservoir level balancing',
  },
  {
    id: 'IND-PATNA',
    name: 'Patna',
    state: 'Bihar',
    lat: 25.5941,
    lng: 85.1376,
    stressIndex: 63,
    demandMld: 680,
    summary: 'Gangetic alluvial aquifer & municipal grid telemetry',
  },
  {
    id: 'IND-BHUBANESWAR',
    name: 'Bhubaneswar',
    state: 'Odisha',
    lat: 20.2961,
    lng: 85.8245,
    stressIndex: 55,
    demandMld: 430,
    summary: '24x7 pressurized drink-from-tap urban metering model',
  },
  {
    id: 'IND-VISAKHAPATNAM',
    name: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    lat: 17.6868,
    lng: 83.2185,
    stressIndex: 69,
    demandMld: 590,
    summary: 'Coastal industrial & port residential supply allocation',
  },
  {
    id: 'IND-KOCHI',
    name: 'Kochi',
    state: 'Kerala',
    lat: 9.9312,
    lng: 76.2673,
    stressIndex: 48,
    demandMld: 410,
    summary: 'Periyar basin & salinity-aware coastal distribution',
  },
  {
    id: 'IND-GUWAHATI',
    name: 'Guwahati',
    state: 'Assam',
    lat: 26.1445,
    lng: 91.7362,
    stressIndex: 49,
    demandMld: 390,
    summary: 'Brahmaputra intake turbidity & hill-zone pumping',
  },
  {
    id: 'IND-CHANDIGARH',
    name: 'Chandigarh',
    state: 'Chandigarh',
    lat: 30.7333,
    lng: 76.7794,
    stressIndex: 72,
    demandMld: 440,
    summary: 'Sector-wise SCADA pressure & NRW monitoring benchmark',
  },
  {
    id: 'IND-SRINAGAR',
    name: 'Srinagar',
    state: 'Jammu & Kashmir',
    lat: 34.0837,
    lng: 74.7973,
    stressIndex: 44,
    demandMld: 360,
    summary: 'Jhelum watershed & winter freeze-protection telemetry',
  },
];
