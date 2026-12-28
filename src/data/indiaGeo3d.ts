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

export interface CityVillageSeed {
  name: string;
  lat: number;
  lng: number;
}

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
  villages: CityVillageSeed[];
}

export const INDIA_WATER_HOTSPOTS: IndiaWaterHotspot[] = [
  {
    id: 'IND-BUTIBORI',
    name: 'Butibori / Nagpur',
    state: 'Maharashtra',
    lat: 20.922,
    lng: 78.997,
    stressIndex: 64,
    demandMld: 12.15,
    isPrimaryDemo: true,
    summary: 'Live AquaCity AI Municipal Pilot • Wena / Wainganga Sub-Basin',
    villages: [
      { name: 'Gumgaon', lat: 20.955, lng: 79.028 },
      { name: 'Takalghat', lat: 20.892, lng: 78.965 },
      { name: 'Bori', lat: 20.916, lng: 78.972 },
      { name: 'Seldoh', lat: 20.848, lng: 78.932 },
      { name: 'Borkhedi', lat: 20.874, lng: 79.018 },
      { name: 'Hingna', lat: 21.084, lng: 78.967 },
    ],
  },
  {
    id: 'IND-DELHI',
    name: 'Delhi NCR',
    state: 'Delhi',
    lat: 28.6139,
    lng: 77.209,
    stressIndex: 92,
    demandMld: 4540,
    summary: 'Yamuna Basin urban thermal & municipal peak load',
    villages: [
      { name: 'Najafgarh', lat: 28.609, lng: 76.985 },
      { name: 'Narela', lat: 28.853, lng: 77.092 },
      { name: 'Alipur', lat: 28.798, lng: 77.133 },
      { name: 'Bawana', lat: 28.799, lng: 77.035 },
      { name: 'Mehrauli', lat: 28.524, lng: 77.185 },
    ],
  },
  {
    id: 'IND-MUMBAI',
    name: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.076,
    lng: 72.8777,
    stressIndex: 68,
    demandMld: 3950,
    summary: 'Bhatsa, Tansa & Vaitarna coastal reservoir network',
    villages: [
      { name: 'Madh', lat: 19.138, lng: 72.794 },
      { name: 'Manori', lat: 19.205, lng: 72.785 },
      { name: 'Gorai', lat: 19.242, lng: 72.789 },
      { name: 'Aarey Colony', lat: 19.146, lng: 72.882 },
      { name: 'Uttan', lat: 19.277, lng: 72.792 },
    ],
  },
  {
    id: 'IND-BENGALURU',
    name: 'Bengaluru',
    state: 'Karnataka',
    lat: 12.9716,
    lng: 77.5946,
    stressIndex: 86,
    demandMld: 2150,
    summary: 'Cauvery pumping grid & Deccan plateau lake chain',
    villages: [
      { name: 'Yelahanka', lat: 13.101, lng: 77.596 },
      { name: 'Devanahalli', lat: 13.247, lng: 77.713 },
      { name: 'Anekal', lat: 12.711, lng: 77.696 },
      { name: 'Hoskote', lat: 13.071, lng: 77.798 },
      { name: 'Kengeri', lat: 12.908, lng: 77.482 },
    ],
  },
  {
    id: 'IND-HYD',
    name: 'Hyderabad',
    state: 'Telangana',
    lat: 17.385,
    lng: 78.4867,
    stressIndex: 74,
    demandMld: 2040,
    summary: 'Godavari-Krishna trunk grid & Osman Sagar watershed',
    villages: [
      { name: 'Shamshabad', lat: 17.261, lng: 78.396 },
      { name: 'Patancheru', lat: 17.532, lng: 78.264 },
      { name: 'Ghatkesar', lat: 17.448, lng: 78.681 },
      { name: 'Shankarpally', lat: 17.456, lng: 78.133 },
      { name: 'Medchal', lat: 17.629, lng: 78.481 },
    ],
  },
  {
    id: 'IND-CHENNAI',
    name: 'Chennai',
    state: 'Tamil Nadu',
    lat: 13.0827,
    lng: 80.2707,
    stressIndex: 81,
    demandMld: 1200,
    summary: 'Chembarambakkam, Red Hills & desalination balancing',
    villages: [
      { name: 'Poonamallee', lat: 13.047, lng: 80.095 },
      { name: 'Minjur', lat: 13.279, lng: 80.261 },
      { name: 'Sriperumbudur', lat: 12.967, lng: 79.941 },
      { name: 'Kelambakkam', lat: 12.785, lng: 80.221 },
      { name: 'Ennore', lat: 13.214, lng: 80.323 },
    ],
  },
  {
    id: 'IND-KOLKATA',
    name: 'Kolkata',
    state: 'West Bengal',
    lat: 22.5726,
    lng: 88.3639,
    stressIndex: 52,
    demandMld: 1850,
    summary: 'Hooghly / Ganga lower delta river intake network',
    villages: [
      { name: 'Baruipur', lat: 22.365, lng: 88.431 },
      { name: 'Sonarpur', lat: 22.441, lng: 88.43 },
      { name: 'Bhangar', lat: 22.502, lng: 88.613 },
      { name: 'Singur', lat: 22.811, lng: 88.234 },
      { name: 'Sankrail', lat: 22.556, lng: 88.221 },
    ],
  },
  {
    id: 'IND-AHMEDABAD',
    name: 'Ahmedabad',
    state: 'Gujarat',
    lat: 23.0225,
    lng: 72.5714,
    stressIndex: 83,
    demandMld: 1580,
    summary: 'Sabarmati & Narmada main canal bulk supply',
    villages: [
      { name: 'Sanand', lat: 22.992, lng: 72.381 },
      { name: 'Dholka', lat: 22.724, lng: 72.441 },
      { name: 'Bavla', lat: 22.828, lng: 72.366 },
      { name: 'Adalaj', lat: 23.167, lng: 72.581 },
      { name: 'Bareja', lat: 22.851, lng: 72.573 },
    ],
  },
  {
    id: 'IND-PUNE',
    name: 'Pune',
    state: 'Maharashtra',
    lat: 18.5204,
    lng: 73.8567,
    stressIndex: 71,
    demandMld: 1620,
    summary: 'Khadakwasla, Panshet & Pavana basin storage grid',
    villages: [
      { name: 'Khadakwasla', lat: 18.441, lng: 73.767 },
      { name: 'Hinjewadi', lat: 18.591, lng: 73.739 },
      { name: 'Wagholi', lat: 18.581, lng: 73.979 },
      { name: 'Lavasa', lat: 18.405, lng: 73.506 },
      { name: 'Uruli Kanchan', lat: 18.486, lng: 74.14 },
    ],
  },
  {
    id: 'IND-SURAT',
    name: 'Surat',
    state: 'Gujarat',
    lat: 21.1702,
    lng: 72.8311,
    stressIndex: 66,
    demandMld: 1490,
    summary: 'Tapi barrage & Ukai dam downstream supply',
    villages: [
      { name: 'Hazira', lat: 21.102, lng: 72.648 },
      { name: 'Kamrej', lat: 21.269, lng: 72.959 },
      { name: 'Olpad', lat: 21.337, lng: 72.752 },
      { name: 'Bardoli', lat: 21.121, lng: 73.112 },
    ],
  },
  {
    id: 'IND-JAIPUR',
    name: 'Jaipur',
    state: 'Rajasthan',
    lat: 26.9124,
    lng: 75.7873,
    stressIndex: 89,
    demandMld: 620,
    summary: 'Bisalpur reservoir transfer & arid-zone balancing',
    villages: [
      { name: 'Amer', lat: 26.985, lng: 75.851 },
      { name: 'Sanganer', lat: 26.819, lng: 75.788 },
      { name: 'Chomu', lat: 27.162, lng: 75.721 },
      { name: 'Bassi', lat: 26.843, lng: 76.048 },
      { name: 'Bagru', lat: 26.813, lng: 75.545 },
    ],
  },
  {
    id: 'IND-LUCKNOW',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    lat: 26.8467,
    lng: 80.9462,
    stressIndex: 77,
    demandMld: 940,
    summary: 'Gomti intake & Sharda canal waterworks grid',
    villages: [
      { name: 'Kakori', lat: 26.876, lng: 80.793 },
      { name: 'Mohanlalganj', lat: 26.678, lng: 80.985 },
      { name: 'Malihabad', lat: 26.919, lng: 80.713 },
      { name: 'Bakshi Ka Talab', lat: 26.993, lng: 80.896 },
    ],
  },
  {
    id: 'IND-VARANASI',
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    lat: 25.3176,
    lng: 82.9739,
    stressIndex: 69,
    demandMld: 540,
    summary: 'Middle Ganga riverfront intake & rural peri-urban belt',
    villages: [
      { name: 'Sarnath', lat: 25.376, lng: 83.022 },
      { name: 'Ramnagar', lat: 25.271, lng: 83.029 },
      { name: 'Chiraigaon', lat: 25.373, lng: 83.077 },
      { name: 'Pindra', lat: 25.448, lng: 82.815 },
    ],
  },
  {
    id: 'IND-BHOPAL',
    name: 'Bhopal',
    state: 'Madhya Pradesh',
    lat: 23.2599,
    lng: 77.4126,
    stressIndex: 61,
    demandMld: 510,
    summary: 'Bhojtal Upper Lake & Kolar dam level tracking',
    villages: [
      { name: 'Berasia', lat: 23.635, lng: 77.434 },
      { name: 'Kolar', lat: 23.162, lng: 77.418 },
      { name: 'Ratibad', lat: 23.175, lng: 77.274 },
      { name: 'Misrod', lat: 23.167, lng: 77.462 },
    ],
  },
  {
    id: 'IND-INDORE',
    name: 'Indore',
    state: 'Madhya Pradesh',
    lat: 22.7196,
    lng: 75.8577,
    stressIndex: 75,
    demandMld: 640,
    summary: 'Narmada-Kshipra pumping & Yashwant Sagar reservoir',
    villages: [
      { name: 'Mhow', lat: 22.552, lng: 75.756 },
      { name: 'Sanwer', lat: 22.971, lng: 75.829 },
      { name: 'Rau', lat: 22.639, lng: 75.813 },
      { name: 'Depalpur', lat: 22.852, lng: 75.542 },
    ],
  },
  {
    id: 'IND-PATNA',
    name: 'Patna',
    state: 'Bihar',
    lat: 25.5941,
    lng: 85.1376,
    stressIndex: 63,
    demandMld: 680,
    summary: 'Ganga-Sone confluence alluvial basin',
    villages: [
      { name: 'Danapur', lat: 25.635, lng: 85.046 },
      { name: 'Phulwari Sharif', lat: 25.573, lng: 85.072 },
      { name: 'Bihta', lat: 25.556, lng: 84.868 },
      { name: 'Fatuha', lat: 25.509, lng: 85.308 },
    ],
  },
  {
    id: 'IND-BHUBANESWAR',
    name: 'Bhubaneswar',
    state: 'Odisha',
    lat: 20.2961,
    lng: 85.8245,
    stressIndex: 55,
    demandMld: 430,
    summary: 'Mahanadi-Kuakhai 24x7 metered urban drink-from-tap',
    villages: [
      { name: 'Pipili', lat: 20.114, lng: 85.833 },
      { name: 'Jatni', lat: 20.159, lng: 85.708 },
      { name: 'Balianta', lat: 20.275, lng: 85.915 },
      { name: 'Dhauli', lat: 20.192, lng: 85.839 },
    ],
  },
  {
    id: 'IND-VISAKHAPATNAM',
    name: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    lat: 17.6868,
    lng: 83.2185,
    stressIndex: 69,
    demandMld: 590,
    summary: 'Polavaram-Yeleru canal & Meghadrigedda reservoir',
    villages: [
      { name: 'Bheemunipatnam', lat: 17.89, lng: 83.452 },
      { name: 'Pendurthi', lat: 17.813, lng: 83.204 },
      { name: 'Anakapalle', lat: 17.691, lng: 83.004 },
      { name: 'Sabbavaram', lat: 17.785, lng: 83.112 },
    ],
  },
  {
    id: 'IND-KOCHI',
    name: 'Kochi',
    state: 'Kerala',
    lat: 9.9312,
    lng: 76.2673,
    stressIndex: 48,
    demandMld: 410,
    summary: 'Periyar river intake & backwater salinity intrusion watch',
    villages: [
      { name: 'Aluva', lat: 10.107, lng: 76.357 },
      { name: 'Chellanam', lat: 9.797, lng: 76.277 },
      { name: 'Kumbalangi', lat: 9.866, lng: 76.283 },
      { name: 'Vypin', lat: 10.029, lng: 76.224 },
    ],
  },
  {
    id: 'IND-THIRUVANANTHAPURAM',
    name: 'Thiruvananthapuram',
    state: 'Kerala',
    lat: 8.5241,
    lng: 76.9366,
    stressIndex: 51,
    demandMld: 380,
    summary: 'Peppara & Aruvikkara reservoir supply chain',
    villages: [
      { name: 'Kovalam', lat: 8.401, lng: 76.979 },
      { name: 'Vellanad', lat: 8.573, lng: 77.052 },
      { name: 'Nedumangad', lat: 8.603, lng: 77.002 },
      { name: 'Vizhinjam', lat: 8.379, lng: 76.992 },
    ],
  },
  {
    id: 'IND-MADURAI',
    name: 'Madurai',
    state: 'Tamil Nadu',
    lat: 9.9252,
    lng: 78.1198,
    stressIndex: 79,
    demandMld: 330,
    summary: 'Vaigai dam basin & Mullaiperiyar seasonal allocation',
    villages: [
      { name: 'Tirupparankundram', lat: 9.878, lng: 78.071 },
      { name: 'Alagar Kovil', lat: 10.074, lng: 78.213 },
      { name: 'Melur', lat: 10.032, lng: 78.338 },
      { name: 'Vadipatti', lat: 10.088, lng: 77.961 },
    ],
  },
  {
    id: 'IND-GUWAHATI',
    name: 'Guwahati',
    state: 'Assam',
    lat: 26.1445,
    lng: 91.7362,
    stressIndex: 49,
    demandMld: 390,
    summary: 'Brahmaputra basin intake & flood-season turbidity monitoring',
    villages: [
      { name: 'Sualkuchi', lat: 26.169, lng: 91.573 },
      { name: 'Hajo', lat: 26.245, lng: 91.525 },
      { name: 'Sonapur', lat: 26.118, lng: 91.976 },
      { name: 'Mirza', lat: 26.077, lng: 91.503 },
    ],
  },
  {
    id: 'IND-CHANDIGARH',
    name: 'Chandigarh',
    state: 'Chandigarh / Punjab',
    lat: 30.7333,
    lng: 76.7794,
    stressIndex: 72,
    demandMld: 440,
    summary: 'Bhakra main line Kajauli waterworks & Sutlej basin',
    villages: [
      { name: 'Mullanpur', lat: 30.793, lng: 76.722 },
      { name: 'Zirakpur', lat: 30.642, lng: 76.817 },
      { name: 'Kharar', lat: 30.746, lng: 76.647 },
      { name: 'Dhanas', lat: 30.758, lng: 76.743 },
    ],
  },
  {
    id: 'IND-SRINAGAR',
    name: 'Srinagar',
    state: 'Jammu & Kashmir',
    lat: 34.0837,
    lng: 74.7973,
    stressIndex: 44,
    demandMld: 360,
    summary: 'Jhelum watershed & Dal-Nigeen spring-fed reservoirs',
    villages: [
      { name: 'Pampore', lat: 34.018, lng: 74.922 },
      { name: 'Ganderbal', lat: 34.226, lng: 74.778 },
      { name: 'Hazratbal', lat: 34.129, lng: 74.841 },
      { name: 'Budgam', lat: 34.02, lng: 74.718 },
    ],
  },
  {
    id: 'IND-DEHRADUN',
    name: 'Dehradun',
    state: 'Uttarakhand',
    lat: 30.3165,
    lng: 78.0322,
    stressIndex: 57,
    demandMld: 290,
    summary: 'Upper Ganga Himalayan spring & Song river recharge',
    villages: [
      { name: 'Sahaspur', lat: 30.388, lng: 77.807 },
      { name: 'Doiwala', lat: 30.176, lng: 78.119 },
      { name: 'Raipur', lat: 30.31, lng: 78.096 },
      { name: 'Vikasnagar', lat: 30.469, lng: 77.775 },
    ],
  },
  {
    id: 'IND-SHIMLA',
    name: 'Shimla',
    state: 'Himachal Pradesh',
    lat: 31.1048,
    lng: 77.1734,
    stressIndex: 67,
    demandMld: 115,
    summary: 'Sutlej-Koldam mountain lift scheme & spring catchment',
    villages: [
      { name: 'Kufri', lat: 31.098, lng: 77.268 },
      { name: 'Mashobra', lat: 31.132, lng: 77.232 },
      { name: 'Shoghi', lat: 31.041, lng: 77.12 },
      { name: 'Fagu', lat: 31.087, lng: 77.302 },
    ],
  },
  {
    id: 'IND-RANCHI',
    name: 'Ranchi',
    state: 'Jharkhand',
    lat: 23.3441,
    lng: 85.3096,
    stressIndex: 62,
    demandMld: 310,
    summary: 'Subarnarekha Getalsud & Kanke Dam reservoir storage',
    villages: [
      { name: 'Kanke', lat: 23.434, lng: 85.321 },
      { name: 'Ormanjhi', lat: 23.479, lng: 85.468 },
      { name: 'Namkum', lat: 23.321, lng: 85.374 },
      { name: 'Tupudana', lat: 23.268, lng: 85.316 },
    ],
  },
  {
    id: 'IND-RAIPUR',
    name: 'Raipur',
    state: 'Chhattisgarh',
    lat: 21.2514,
    lng: 81.6296,
    stressIndex: 60,
    demandMld: 420,
    summary: 'Mahanadi-Kharun river & Ravishankar Sagar feed',
    villages: [
      { name: 'Naya Raipur', lat: 21.164, lng: 81.773 },
      { name: 'Abhanpur', lat: 21.059, lng: 81.747 },
      { name: 'Arang', lat: 21.196, lng: 81.969 },
      { name: 'Dharsiwa', lat: 21.404, lng: 81.652 },
    ],
  },
  {
    id: 'IND-PANAJI',
    name: 'Panaji',
    state: 'Goa',
    lat: 15.4909,
    lng: 73.8278,
    stressIndex: 43,
    demandMld: 185,
    summary: 'Mandovi-Selaulim reservoir & coastal Konkan belt',
    villages: [
      { name: 'Old Goa', lat: 15.502, lng: 73.912 },
      { name: 'Dona Paula', lat: 15.456, lng: 73.803 },
      { name: 'Calangute', lat: 15.544, lng: 73.755 },
      { name: 'Aldona', lat: 15.59, lng: 73.873 },
    ],
  },
  {
    id: 'IND-IMPHAL',
    name: 'Imphal',
    state: 'Manipur',
    lat: 24.817,
    lng: 93.9368,
    stressIndex: 46,
    demandMld: 140,
    summary: 'Loktak-Imphal river catchment & Singda dam',
    villages: [
      { name: 'Moirang', lat: 24.502, lng: 93.776 },
      { name: 'Thoubal', lat: 24.636, lng: 93.997 },
      { name: 'Bishnupur', lat: 24.609, lng: 93.777 },
      { name: 'Sekmai', lat: 24.956, lng: 93.884 },
    ],
  },
  {
    id: 'IND-SHILLONG',
    name: 'Shillong',
    state: 'Meghalaya',
    lat: 25.5788,
    lng: 91.8933,
    stressIndex: 38,
    demandMld: 120,
    summary: 'Umiam lake catchment & high-rainfall Khasi hills',
    villages: [
      { name: 'Sohra (Cherrapunji)', lat: 25.27, lng: 91.732 },
      { name: 'Mawlynnong', lat: 25.202, lng: 91.916 },
      { name: 'Smit', lat: 25.512, lng: 91.958 },
      { name: 'Umiam', lat: 25.676, lng: 91.908 },
    ],
  },
  {
    id: 'IND-AGARTALA',
    name: 'Agartala',
    state: 'Tripura',
    lat: 23.8315,
    lng: 91.2868,
    stressIndex: 45,
    demandMld: 165,
    summary: 'Haora river & Gumti basin municipal waterworks',
    villages: [
      { name: 'Jirania', lat: 23.829, lng: 91.425 },
      { name: 'Bishalgarh', lat: 23.675, lng: 91.275 },
      { name: 'Mohanpur', lat: 23.972, lng: 91.368 },
      { name: 'Melaghar', lat: 23.494, lng: 91.335 },
    ],
  },
];

