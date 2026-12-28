// AquaCity AI — Pure HTML + Tailwind CSS Dataset & Decision-Support Engines
(function () {
  const STORAGE_KEY = 'aquacity_ai_html_v2';

  const DEMO_ZONES = [
    {
      id: 'SEC-BUTIBORI',
      code: 'BUTIBORI',
      name: 'Butibori Central & Civic Core',
      wardRange: 'Wards 1 – 3',
      dominantCategory: 'Household',
      population: 14200,
      baseDemandLiters: 2130000,
      currentDemandLiters: 2130000,
      currentSupplyLiters: 2160000,
      proposedAllocationLiters: 2130000,
      manualAllocationLiters: null,
      pressureBar: 3.62,
      distributionLossPct: 5.4,
      priorityWeight: 92,
      status: 'healthy',
      center: [20.9255, 78.992],
      polygon: [
        [20.9295, 78.9855],
        [20.9295, 78.998],
        [20.921, 78.998],
        [20.921, 78.9855],
      ],
    },
    {
      id: 'SEC-GUMGAON',
      code: 'GUMGAON',
      name: 'MIDC Residential & Gumgaon Belt',
      wardRange: 'Wards 4 – 6',
      dominantCategory: 'Household',
      population: 18600,
      baseDemandLiters: 2680000,
      currentDemandLiters: 2680000,
      currentSupplyLiters: 2560000,
      proposedAllocationLiters: 2650000,
      manualAllocationLiters: null,
      pressureBar: 3.38,
      distributionLossPct: 8.2,
      priorityWeight: 88,
      status: 'normal',
      center: [20.925, 79.0055],
      polygon: [
        [20.9295, 78.9988],
        [20.9295, 79.0125],
        [20.9205, 79.0125],
        [20.9205, 78.9988],
      ],
    },
    {
      id: 'SEC-IND-II',
      code: 'MIDC-IND',
      name: 'MIDC Industrial Corridor (Phase II)',
      wardRange: 'MIDC Sector II',
      dominantCategory: 'Industrial',
      population: 6800,
      baseDemandLiters: 3150000,
      currentDemandLiters: 3150000,
      currentSupplyLiters: 3180000,
      proposedAllocationLiters: 3150000,
      manualAllocationLiters: null,
      pressureBar: 3.95,
      distributionLossPct: 4.8,
      priorityWeight: 70,
      status: 'healthy',
      center: [20.914, 79.017],
      polygon: [
        [20.9198, 79.0065],
        [20.9198, 79.0265],
        [20.9082, 79.0265],
        [20.9082, 79.0065],
      ],
    },
    {
      id: 'SEC-TAKALGHAT',
      code: 'TAKALGHAT',
      name: 'Takalghat & South Village Cluster',
      wardRange: 'Wards 7 – 9',
      dominantCategory: 'Household',
      population: 11400,
      baseDemandLiters: 1580000,
      currentDemandLiters: 1580000,
      currentSupplyLiters: 1510000,
      proposedAllocationLiters: 1570000,
      manualAllocationLiters: null,
      pressureBar: 3.12,
      distributionLossPct: 7.1,
      priorityWeight: 82,
      status: 'normal',
      center: [20.911, 78.994],
      polygon: [
        [20.9195, 78.984],
        [20.9195, 79.0045],
        [20.9035, 79.0045],
        [20.9035, 78.984],
      ],
    },
    {
      id: 'SEC-BORI',
      code: 'BORI-HUB',
      name: 'Bori Lakefront & Institutional Hub',
      wardRange: 'Civic & Health Precinct',
      dominantCategory: 'Institutional',
      population: 7500,
      baseDemandLiters: 1160000,
      currentDemandLiters: 1160000,
      currentSupplyLiters: 1190000,
      proposedAllocationLiters: 1160000,
      manualAllocationLiters: null,
      pressureBar: 3.74,
      distributionLossPct: 4.1,
      priorityWeight: 96,
      status: 'healthy',
      center: [20.917, 78.978],
      polygon: [
        [20.9235, 78.9715],
        [20.9235, 78.9845],
        [20.9105, 78.9845],
        [20.9105, 78.9715],
      ],
    },
    {
      id: 'SEC-SELDOH',
      code: 'NH44-NORTH',
      name: 'North Transit & Seldoh Commercial',
      wardRange: 'Wards 10 – 12',
      dominantCategory: 'Commercial',
      population: 9100,
      baseDemandLiters: 1450000,
      currentDemandLiters: 1450000,
      currentSupplyLiters: 1380000,
      proposedAllocationLiters: 1430000,
      manualAllocationLiters: null,
      pressureBar: 3.24,
      distributionLossPct: 6.9,
      priorityWeight: 76,
      status: 'normal',
      center: [20.935, 78.997],
      polygon: [
        [20.9405, 78.9865],
        [20.9405, 79.0075],
        [20.9305, 79.0075],
        [20.9305, 78.9865],
      ],
    },
  ];

  const DEMO_RESERVOIRS = [
    {
      id: 'RES-01',
      name: 'Wena Barrage Intake Reservoir (Demo)',
      shortName: 'Wena Intake',
      type: 'Barrage Intake',
      totalCapacityLiters: 18000000,
      currentLevelLiters: 14220000,
      inflowLpm: 5650,
      outflowLpm: 5420,
      coordinates: [20.9345, 78.9645],
      elevationMeters: 294,
      servingZoneIds: ['SEC-BUTIBORI', 'SEC-BORI', 'SEC-SELDOH'],
    },
    {
      id: 'RES-02',
      name: 'ESR-North Elevated Tank (Demo)',
      shortName: 'ESR-North',
      type: 'Elevated Service Reservoir',
      totalCapacityLiters: 4500000,
      currentLevelLiters: 3690000,
      inflowLpm: 2310,
      outflowLpm: 2190,
      coordinates: [20.9355, 78.9955],
      elevationMeters: 312,
      servingZoneIds: ['SEC-BUTIBORI', 'SEC-GUMGAON', 'SEC-SELDOH'],
    },
    {
      id: 'RES-03',
      name: 'MIDC Master Balancing Sump (Demo)',
      shortName: 'MIDC Sump',
      type: 'Master Balancing Sump',
      totalCapacityLiters: 6200000,
      currentLevelLiters: 4712000,
      inflowLpm: 2540,
      outflowLpm: 2490,
      coordinates: [20.9165, 79.0205],
      elevationMeters: 301,
      servingZoneIds: ['SEC-GUMGAON', 'SEC-IND-II'],
    },
    {
      id: 'RES-04',
      name: 'South Ward Ground Storage GSR-04 (Demo)',
      shortName: 'South GSR-04',
      type: 'Ground Storage Tank',
      totalCapacityLiters: 3100000,
      currentLevelLiters: 2418000,
      inflowLpm: 1290,
      outflowLpm: 1245,
      coordinates: [20.9055, 78.9915],
      elevationMeters: 289,
      servingZoneIds: ['SEC-TAKALGHAT', 'SEC-BORI'],
    },
  ];

  const DEMO_WTPS = [
    {
      id: 'WTP-01',
      name: 'Butibori Main Water Treatment Plant (15 MLD Demo)',
      capacityLitersPerDay: 15000000,
      currentOutputLitersPerDay: 9650000,
      turbidityNtu: 0.42,
      residualChlorineMgL: 0.65,
      coordinates: [20.9305, 78.9775],
    },
    {
      id: 'WTP-02',
      name: 'MIDC Auxiliary Filtration Unit (6 MLD Demo)',
      capacityLitersPerDay: 6000000,
      currentOutputLitersPerDay: 3920000,
      turbidityNtu: 0.38,
      residualChlorineMgL: 0.58,
      coordinates: [20.9205, 79.0145],
    },
  ];

  const DEMO_PIPELINES = [
    {
      id: 'PIPE-01',
      name: 'Trunk Main 01 (WTP-01 → Butibori Central)',
      toZoneId: 'SEC-BUTIBORI',
      diameterMm: 600,
      flowLpm: 1520,
      pressureBar: 3.65,
      status: 'normal',
      path: [
        [20.9345, 78.9645],
        [20.9305, 78.9775],
        [20.9255, 78.992],
      ],
    },
    {
      id: 'PIPE-02',
      name: 'Distribution Line 02 (ESR-North → NH44 Seldoh)',
      toZoneId: 'SEC-SELDOH',
      diameterMm: 400,
      flowLpm: 960,
      pressureBar: 3.28,
      status: 'normal',
      path: [
        [20.9305, 78.9775],
        [20.9355, 78.9955],
        [20.935, 78.997],
      ],
    },
    {
      id: 'PIPE-03',
      name: 'Distribution Line 03 (Central → Gumgaon Belt)',
      toZoneId: 'SEC-GUMGAON',
      diameterMm: 450,
      flowLpm: 1780,
      pressureBar: 3.4,
      status: 'normal',
      path: [
        [20.9355, 78.9955],
        [20.9255, 78.992],
        [20.925, 79.0055],
      ],
    },
    {
      id: 'PIPE-04',
      name: 'MIDC Industrial Feeder 04 (WTP-02 → MIDC Phase II)',
      toZoneId: 'SEC-IND-II',
      diameterMm: 550,
      flowLpm: 2210,
      pressureBar: 3.95,
      status: 'normal',
      path: [
        [20.9205, 79.0145],
        [20.9165, 79.0205],
        [20.914, 79.017],
      ],
    },
    {
      id: 'PIPE-05',
      name: 'South Ward Spine 05 (GSR-04 → Takalghat)',
      toZoneId: 'SEC-TAKALGHAT',
      diameterMm: 350,
      flowLpm: 1050,
      pressureBar: 3.12,
      status: 'normal',
      path: [
        [20.9255, 78.992],
        [20.911, 78.994],
        [20.9055, 78.9915],
      ],
    },
    {
      id: 'PIPE-06',
      name: 'Institutional Bypass 06 (WTP-01 → Bori Hub)',
      toZoneId: 'SEC-BORI',
      diameterMm: 300,
      flowLpm: 825,
      pressureBar: 3.74,
      status: 'normal',
      path: [
        [20.9305, 78.9775],
        [20.917, 78.978],
        [20.9055, 78.9915],
      ],
    },
  ];

  const nowIso = new Date().toISOString();
  const DEMO_SENSORS = [
    { id: 'S-1', sensorId: 'FM-BTB-01', label: 'Central Civic Trunk Intake', zoneId: 'SEC-BUTIBORI', zoneName: 'Butibori Central & Civic Core', pipelineId: 'PIPE-01', flowRateLpm: 1505, baselineFlowLpm: 1500, totalSuppliedLiters: 1482000, accountedConsumerLiters: 1402000, pressureBar: 3.62, baselinePressureBar: 3.62, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9268, 78.989] },
    { id: 'S-2', sensorId: 'FM-BTB-02', label: 'Ward 2 Branch Valve Meter', zoneId: 'SEC-BUTIBORI', zoneName: 'Butibori Central & Civic Core', pipelineId: 'PIPE-01', flowRateLpm: 682, baselineFlowLpm: 680, totalSuppliedLiters: 678000, accountedConsumerLiters: 641000, pressureBar: 3.55, baselinePressureBar: 3.56, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9235, 78.9945] },
    { id: 'S-3', sensorId: 'FM-GUM-01', label: 'MIDC Residential Feeder Head', zoneId: 'SEC-GUMGAON', zoneName: 'MIDC Residential & Gumgaon Belt', pipelineId: 'PIPE-03', flowRateLpm: 1778, baselineFlowLpm: 1780, totalSuppliedLiters: 1740000, accountedConsumerLiters: 1598000, pressureBar: 3.4, baselinePressureBar: 3.4, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9255, 79.002] },
    { id: 'S-4', sensorId: 'FM-LINE-03', label: 'Distribution Line 03 Junction', zoneId: 'SEC-GUMGAON', zoneName: 'MIDC Residential & Gumgaon Belt', pipelineId: 'PIPE-03', flowRateLpm: 845, baselineFlowLpm: 840, totalSuppliedLiters: 820000, accountedConsumerLiters: 751000, pressureBar: 3.38, baselinePressureBar: 3.4, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9232, 79.0085] },
    { id: 'S-5', sensorId: 'FM-IND-01', label: 'MIDC Phase II Main Manifold', zoneId: 'SEC-IND-II', zoneName: 'MIDC Industrial Corridor (Phase II)', pipelineId: 'PIPE-04', flowRateLpm: 2210, baselineFlowLpm: 2205, totalSuppliedLiters: 2180000, accountedConsumerLiters: 2075000, pressureBar: 3.95, baselinePressureBar: 3.95, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9158, 79.0165] },
    { id: 'S-6', sensorId: 'FM-IND-02', label: 'Textile Cluster Sub-Header', zoneId: 'SEC-IND-II', zoneName: 'MIDC Industrial Corridor (Phase II)', pipelineId: 'PIPE-04', flowRateLpm: 990, baselineFlowLpm: 995, totalSuppliedLiters: 1000000, accountedConsumerLiters: 952000, pressureBar: 3.88, baselinePressureBar: 3.9, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9112, 79.021] },
    { id: 'S-7', sensorId: 'FM-TAK-01', label: 'Takalghat South Trunk Meter', zoneId: 'SEC-TAKALGHAT', zoneName: 'Takalghat & South Village Cluster', pipelineId: 'PIPE-05', flowRateLpm: 1052, baselineFlowLpm: 1050, totalSuppliedLiters: 1040000, accountedConsumerLiters: 966000, pressureBar: 3.12, baselinePressureBar: 3.14, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.913, 78.994] },
    { id: 'S-8', sensorId: 'FM-TAK-02', label: 'Ward 9 Tail-End Pressure Node', zoneId: 'SEC-TAKALGHAT', zoneName: 'Takalghat & South Village Cluster', pipelineId: 'PIPE-05', flowRateLpm: 468, baselineFlowLpm: 470, totalSuppliedLiters: 470000, accountedConsumerLiters: 432000, pressureBar: 2.95, baselinePressureBar: 2.98, connectionStatus: 'intermittent', lastUpdated: nowIso, coordinates: [20.907, 78.9885] },
    { id: 'S-9', sensorId: 'FM-BOR-01', label: 'Primary Health & Civic Header', zoneId: 'SEC-BORI', zoneName: 'Bori Lakefront & Institutional Hub', pipelineId: 'PIPE-06', flowRateLpm: 824, baselineFlowLpm: 825, totalSuppliedLiters: 1190000, accountedConsumerLiters: 1141000, pressureBar: 3.74, baselinePressureBar: 3.74, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9182, 78.9785] },
    { id: 'S-10', sensorId: 'FM-SEL-01', label: 'North NH-44 Market Line', zoneId: 'SEC-SELDOH', zoneName: 'North Transit & Seldoh Commercial', pipelineId: 'PIPE-02', flowRateLpm: 960, baselineFlowLpm: 960, totalSuppliedLiters: 1380000, accountedConsumerLiters: 1285000, pressureBar: 3.24, baselinePressureBar: 3.25, connectionStatus: 'online', lastUpdated: nowIso, coordinates: [20.9345, 78.999] },
    { id: 'S-11', sensorId: 'FM-SEL-02', label: 'Highway Bus Depot Check Meter', zoneId: 'SEC-SELDOH', zoneName: 'North Transit & Seldoh Commercial', pipelineId: 'PIPE-02', flowRateLpm: 0, baselineFlowLpm: 290, totalSuppliedLiters: 245000, accountedConsumerLiters: 230000, pressureBar: 0, baselinePressureBar: 3.1, connectionStatus: 'disconnected', lastUpdated: new Date(Date.now() - 18 * 60 * 1000).toISOString(), coordinates: [20.9378, 78.992] },
  ];

  const DEMO_ALERTS = [
    {
      id: 'ALT-001',
      title: 'Telemetry heartbeat missed on FM-SEL-02',
      message: 'Highway Bus Depot Check Meter in North Transit & Seldoh has not reported in 18 minutes. Last known pressure was 3.10 bar.',
      type: 'sensor_disconnected',
      severity: 'warning',
      zoneName: 'North Transit & Seldoh Commercial',
      ruleExplanation: 'Rule: LoRaWAN gateway missed 3 consecutive polling intervals.',
      timestamp: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
      acknowledged: false,
    },
    {
      id: 'ALT-002',
      title: 'Minor tail-end pressure dip in Takalghat Ward 9',
      message: 'Evening peak draw lowered terminal pressure to 2.95 bar near Takalghat South Village Cluster.',
      type: 'high_demand',
      severity: 'info',
      zoneName: 'Takalghat & South Village Cluster',
      ruleExplanation: 'Rule: Informational watch when terminal pressure dips below 3.00 bar.',
      timestamp: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
      acknowledged: true,
    },
    {
      id: 'ALT-003',
      title: 'Daily chlorination & turbidity check passed at WTP-01',
      message: 'Butibori Main WTP effluent verified at 0.42 NTU turbidity and 0.65 mg/L residual chlorine.',
      type: 'abnormal_flow',
      severity: 'info',
      zoneName: 'Butibori Central & Civic Core',
      ruleExplanation: 'Routine automated SCADA compliance log (CPHEEO standard).',
      timestamp: new Date(Date.now() - 135 * 60 * 1000).toISOString(),
      acknowledged: true,
    },
  ];

  const DEMO_CONSUMERS = [
    { id: 'C-01', consumerId: 'BNP-HH-1042', name: 'Ward 1 Cluster — Deshmukh Nagar Co-op', zoneId: 'SEC-BUTIBORI', zoneName: 'Butibori Central & Civic Core', category: 'Household', dailyConsumptionLiters: 48500, monthlyConsumptionLiters: 1455000, accountStatus: 'Active' },
    { id: 'C-02', consumerId: 'BNP-HH-1088', name: 'Shivaji Chowk Housing Society (Demo)', zoneId: 'SEC-BUTIBORI', zoneName: 'Butibori Central & Civic Core', category: 'Household', dailyConsumptionLiters: 36200, monthlyConsumptionLiters: 1086000, accountStatus: 'Active' },
    { id: 'C-03', consumerId: 'BNP-IN-2004', name: 'Butibori Rural Primary Health Centre', zoneId: 'SEC-BORI', zoneName: 'Bori Lakefront & Institutional Hub', category: 'Institutional', dailyConsumptionLiters: 64000, monthlyConsumptionLiters: 1920000, accountStatus: 'Active' },
    { id: 'C-04', consumerId: 'BNP-IN-2011', name: 'Z.P. High School & Junior College Campus', zoneId: 'SEC-BORI', zoneName: 'Bori Lakefront & Institutional Hub', category: 'Institutional', dailyConsumptionLiters: 41200, monthlyConsumptionLiters: 1112400, accountStatus: 'Active' },
    { id: 'C-05', consumerId: 'BNP-CM-3015', name: 'NH-44 Central Market & Mandi Complex', zoneId: 'SEC-SELDOH', zoneName: 'North Transit & Seldoh Commercial', category: 'Commercial', dailyConsumptionLiters: 79400, monthlyConsumptionLiters: 2382000, accountStatus: 'Active' },
    { id: 'C-06', consumerId: 'BNP-ID-4001', name: 'Vidarbha Spinning & Dyeing Unit (Demo)', zoneId: 'SEC-IND-II', zoneName: 'MIDC Industrial Corridor (Phase II)', category: 'Industrial', dailyConsumptionLiters: 420000, monthlyConsumptionLiters: 12180000, accountStatus: 'Active' },
    { id: 'C-07', consumerId: 'BNP-ID-4008', name: 'Nagpur Cold-Chain & Agro Logistics', zoneId: 'SEC-IND-II', zoneName: 'MIDC Industrial Corridor (Phase II)', category: 'Industrial', dailyConsumptionLiters: 265000, monthlyConsumptionLiters: 7950000, accountStatus: 'Active' },
    { id: 'C-08', consumerId: 'BNP-ID-4019', name: 'Butibori Precision Engineering Works', zoneId: 'SEC-IND-II', zoneName: 'MIDC Industrial Corridor (Phase II)', category: 'Industrial', dailyConsumptionLiters: 188000, monthlyConsumptionLiters: 5452000, accountStatus: 'Active' },
    { id: 'C-09', consumerId: 'BNP-HH-1124', name: 'MIDC Workers Colony Block B (Demo)', zoneId: 'SEC-GUMGAON', zoneName: 'MIDC Residential & Gumgaon Belt', category: 'Household', dailyConsumptionLiters: 94000, monthlyConsumptionLiters: 2820000, accountStatus: 'High Usage' },
    { id: 'C-10', consumerId: 'BNP-HH-1159', name: 'Ward 5 Ambedkar Nagar Domestic Grid', zoneId: 'SEC-GUMGAON', zoneName: 'MIDC Residential & Gumgaon Belt', category: 'Household', dailyConsumptionLiters: 72600, monthlyConsumptionLiters: 2178000, accountStatus: 'Active' },
    { id: 'C-11', consumerId: 'BNP-CM-3042', name: 'MIDC Commercial Arcade & Plaza', zoneId: 'SEC-GUMGAON', zoneName: 'MIDC Residential & Gumgaon Belt', category: 'Commercial', dailyConsumptionLiters: 54800, monthlyConsumptionLiters: 1644000, accountStatus: 'Active' },
    { id: 'C-12', consumerId: 'BNP-HH-1203', name: 'Takalghat Gram Extension Cluster', zoneId: 'SEC-TAKALGHAT', zoneName: 'Takalghat & South Village Cluster', category: 'Household', dailyConsumptionLiters: 58400, monthlyConsumptionLiters: 1752000, accountStatus: 'Active' },
    { id: 'C-13', consumerId: 'BNP-CM-3089', name: 'Highway Logistics & Fuel Terminal', zoneId: 'SEC-SELDOH', zoneName: 'North Transit & Seldoh Commercial', category: 'Commercial', dailyConsumptionLiters: 46500, monthlyConsumptionLiters: 1395000, accountStatus: 'Active' },
    { id: 'C-14', consumerId: 'BNP-IN-2044', name: 'Butibori Nagar Parishad Admin Bhavan', zoneId: 'SEC-BUTIBORI', zoneName: 'Butibori Central & Civic Core', category: 'Institutional', dailyConsumptionLiters: 29000, monthlyConsumptionLiters: 870000, accountStatus: 'Active' },
    { id: 'C-15', consumerId: 'BNP-ID-4033', name: 'Deccan Polymer Packaging Plant (Demo)', zoneId: 'SEC-IND-II', zoneName: 'MIDC Industrial Corridor (Phase II)', category: 'Industrial', dailyConsumptionLiters: 312000, monthlyConsumptionLiters: 9048000, accountStatus: 'Active' },
    { id: 'C-16', consumerId: 'BNP-CM-3112', name: 'Butibori Railway Station Catering & Yard', zoneId: 'SEC-SELDOH', zoneName: 'North Transit & Seldoh Commercial', category: 'Commercial', dailyConsumptionLiters: 63200, monthlyConsumptionLiters: 1896000, accountStatus: 'Active' },
  ];

  function buildHistoricalDays() {
    const base = new Date();
    const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const pattern = [
      11850000, 11720000, 11910000, 12040000, 12210000, 12480000, 12360000,
      11980000, 11890000, 12090000, 12180000, 12320000, 12560000, 12150000,
    ];
    return pattern.map((demand, idx) => {
      const i = 13 - idx;
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      return {
        date: d.toISOString().slice(0, 10),
        dayLabel: `${labels[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`,
        suppliedLiters: Math.round(demand * (1.012 + Math.sin(i * 0.7) * 0.015)),
        demandLiters: demand,
        avgTempC: Number((30.5 + Math.cos(i * 0.5) * 2.4).toFixed(1)),
        lossPct: Number((5.8 + Math.sin(i) * 0.9).toFixed(1)),
      };
    });
  }

  function buildHourlySeries(sim) {
    const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
    const dW = [0.42, 0.36, 0.48, 0.96, 1.38, 1.12, 0.94, 0.88, 0.95, 1.28, 1.18, 0.68];
    const sW = [0.52, 0.48, 0.62, 1.05, 1.32, 1.16, 1.0, 0.95, 1.02, 1.26, 1.15, 0.76];
    return hours.map((hour, idx) => ({
      hour,
      demandLiters: Math.round(505000 * dW[idx] * (sim ? 1.18 : 1)),
      supplyLiters: Math.round(505000 * sW[idx] * (sim ? 0.83 : 1)),
    }));
  }

  function createInitialState() {
    return {
      simulationActive: false,
      simulationLevel: 'moderate',
      liveTelemetryRunning: true,
      tickCount: 0,
      lastTickAt: new Date().toISOString(),
      zones: structuredClone(DEMO_ZONES),
      reservoirs: structuredClone(DEMO_RESERVOIRS),
      treatmentFacilities: structuredClone(DEMO_WTPS),
      pipelines: structuredClone(DEMO_PIPELINES),
      sensors: structuredClone(DEMO_SENSORS),
      alerts: structuredClone(DEMO_ALERTS),
      consumers: structuredClone(DEMO_CONSUMERS),
      historicalDays: buildHistoricalDays(),
      hourlySeries: buildHourlySeries(false),
      forecastSettings: { horizonDays: 7, season: 'summer', ambientTempC: 34, populationGrowthPct: 2.5 },
      thresholds: { flowSpikePct: 22, flowDropPct: 20, pressureDropPct: 18, unaccountedLossPct: 12, lowReservoirPct: 40 },
    };
  }

  function computeSmartAllocations(zones, totalAvailableSupply) {
    const locked = zones.filter((z) => z.manualAllocationLiters !== null);
    const auto = zones.filter((z) => z.manualAllocationLiters === null);
    let remaining = Math.max(0, totalAvailableSupply);
    const proposed = new Map();

    locked.forEach((z) => {
      const granted = Math.min(remaining, Math.max(0, z.manualAllocationLiters));
      proposed.set(z.id, Math.round(granted));
      remaining -= granted;
    });

    const totalAutoDemand = auto.reduce((a, z) => a + z.currentDemandLiters, 0);
    if (auto.length > 0) {
      if (remaining >= totalAutoDemand) {
        auto.forEach((z) => proposed.set(z.id, Math.round(z.currentDemandLiters)));
      } else {
        const lifelines = new Map();
        let totalFloor = 0;
        auto.forEach((z) => {
          const floor = z.currentDemandLiters * (z.dominantCategory === 'Institutional' || z.dominantCategory === 'Household' ? 0.72 : 0.55);
          lifelines.set(z.id, floor);
          totalFloor += floor;
        });

        if (remaining <= totalFloor) {
          const wSum = auto.reduce((a, z) => a + lifelines.get(z.id) * (z.priorityWeight / 50), 0);
          auto.forEach((z) => {
            const share = wSum > 0 ? (lifelines.get(z.id) * (z.priorityWeight / 50)) / wSum : 1 / auto.length;
            proposed.set(z.id, Math.round(remaining * share));
          });
        } else {
          const residual = remaining - totalFloor;
          let wUnmet = 0;
          const unmet = new Map();
          auto.forEach((z) => {
            const u = Math.max(0, z.currentDemandLiters - lifelines.get(z.id));
            unmet.set(z.id, u);
            wUnmet += u * z.priorityWeight;
          });
          auto.forEach((z) => {
            const bonus = wUnmet > 0 ? residual * ((unmet.get(z.id) * z.priorityWeight) / wUnmet) : 0;
            proposed.set(z.id, Math.min(z.currentDemandLiters, Math.round(lifelines.get(z.id) + bonus)));
          });
        }
      }
    }

    return zones.map((z) => {
      const prop = proposed.get(z.id) ?? z.currentSupplyLiters;
      const eff = z.manualAllocationLiters !== null ? z.manualAllocationLiters : prop;
      const coveragePct = z.currentDemandLiters > 0 ? (eff / z.currentDemandLiters) * 100 : 100;
      let rationale = 'Balanced supply meets projected zone demand.';
      if (z.manualAllocationLiters !== null) rationale = 'Manual operator override active for this zone.';
      else if (eff - z.currentDemandLiters < -1000) {
        rationale = z.priorityWeight >= 85
          ? `High priority weight (${z.priorityWeight}) preserves ${coveragePct.toFixed(0)}% essential civic coverage.`
          : `Controlled curtailment (${coveragePct.toFixed(0)}% coverage) to protect residential & institutional zones.`;
      } else if (prop > z.currentSupplyLiters + 25000) {
        rationale = `Reallocates +${Math.round((prop - z.currentSupplyLiters) / 1000)} kL to close deficit.`;
      }
      return {
        zoneId: z.id,
        zoneName: z.name,
        dominantCategory: z.dominantCategory,
        priorityWeight: z.priorityWeight,
        demandLiters: z.currentDemandLiters,
        currentSupplyLiters: z.currentSupplyLiters,
        proposedAllocationLiters: prop,
        manualOverrideLiters: z.manualAllocationLiters,
        effectiveAllocationLiters: eff,
        coveragePct,
        rationale,
      };
    });
  }

  function computeCityForecast(state) {
    const recent = state.historicalDays.slice(-7);
    let wSum = 0;
    let wTot = 0;
    recent.forEach((d, idx) => {
      wSum += d.demandLiters * (idx + 1);
      wTot += idx + 1;
    });
    const wma = wTot > 0 ? wSum / wTot : 12150000;
    const curDemand = state.zones.reduce((a, z) => a + z.currentDemandLiters, 0);
    const base = wma * 0.7 + curDemand * 0.3;

    const totalResPct =
      state.reservoirs.reduce((a, r) => a + r.currentLevelLiters, 0) /
      Math.max(1, state.reservoirs.reduce((a, r) => a + r.totalCapacityLiters, 0));
    const curSupply = state.zones.reduce((a, z) => a + z.currentSupplyLiters, 0);
    const supplyBase = state.simulationActive
      ? curSupply * 0.96
      : Math.max(curSupply, 12350000 * Math.min(1.04, Math.max(0.72, totalResPct + 0.25)));

    const DOW = [1.05, 0.99, 0.98, 1.0, 1.01, 1.02, 1.06];
    const SEASON = { winter: 0.96, monsoon: 0.91, summer: 1.14 };
    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const { season, ambientTempC, populationGrowthPct, horizonDays } = state.forecastSettings;

    const thermalMult = Math.min(1.24, Math.max(0.88, 1 + (ambientTempC - 30) * 0.0085));
    const seasonMult = SEASON[season] || 1.0;
    const popMult = 1 + populationGrowthPct / 100;

    const series = [];
    const measuredSlice = state.historicalDays.slice(-5);
    measuredSlice.forEach((h) => {
      series.push({
        dayName: h.dayLabel,
        kind: 'measured',
        measuredDemandLiters: h.demandLiters,
        forecastDemandLiters: null,
        projectedSupplyLiters: h.suppliedLiters,
      });
    });

    const lastDate = new Date(measuredSlice[measuredSlice.length - 1].date);
    let total7dDemand = 0;
    let total7dShortage = 0;

    for (let i = 1; i <= horizonDays; i++) {
      const td = new Date(lastDate);
      td.setDate(lastDate.getDate() + i);
      const dow = td.getDay();
      const pred = Math.round(base * DOW[dow] * seasonMult * thermalMult * popMult);
      const sup = Math.round(supplyBase * (state.simulationActive ? 1 - i * 0.015 : 1 + Math.cos(i * 0.6) * 0.008));
      const shortage = Math.max(0, pred - sup);
      if (i <= 7) {
        total7dDemand += pred;
        total7dShortage += shortage;
      }
      series.push({
        dayName: `${DAY_NAMES[dow]} +${i}d`,
        kind: 'forecast',
        measuredDemandLiters: null,
        forecastDemandLiters: pred,
        projectedSupplyLiters: sup,
      });
    }

    const avgDaily = total7dDemand / Math.min(7, horizonDays);
    const zoneSummaries = state.zones.map((z) => {
      const share = z.currentDemandLiters / Math.max(1, curDemand);
      const avg = Math.round(avgDaily * share);
      return {
        zoneId: z.id,
        zoneName: z.name,
        avgDailyForecastLiters: avg,
        peakDayLiters: Math.round(avg * 1.07),
        currentSupplyLiters: z.currentSupplyLiters,
        expectedGapLiters: z.currentSupplyLiters - avg,
      };
    });

    return {
      series,
      zoneSummaries,
      predictedNext7DaysTotalLiters: total7dDemand,
      expectedShortageTotalLiters: total7dShortage,
      peakWindowLabel: season === 'summer' ? '06:00 – 09:30 AM & 18:30 – 21:30 PM' : '06:30 – 09:00 AM & 18:00 – 20:30 PM',
      modelAccuracyPct: 96.4,
    };
  }

  function evaluateAnomalies(state) {
    const th = state.thresholds;
    const diags = [];
    state.sensors.forEach((s) => {
      if (s.connectionStatus === 'disconnected') {
        diags.push({
          sensorId: s.sensorId,
          zoneName: s.zoneName,
          category: 'Sensor Offline',
          severity: 'warning',
          headline: `Telemetry offline on ${s.sensorId} (${s.zoneName})`,
          metricValue: '0 L/min',
          expectedRange: `${Math.round(s.baselineFlowLpm * 0.85)}–${Math.round(s.baselineFlowLpm * 1.15)} L/min`,
          explanation: 'Gateway missed consecutive polling packets; check telemetry link.',
          recommendedAction: 'Dispatch technician to inspect ultrasonic meter battery/gateway.',
        });
        return;
      }
      const flowDev = ((s.flowRateLpm - s.baselineFlowLpm) / Math.max(1, s.baselineFlowLpm)) * 100;
      const presDrop = ((s.baselinePressureBar - s.pressureBar) / Math.max(0.1, s.baselinePressureBar)) * 100;
      const nrwPct = ((s.totalSuppliedLiters - s.accountedConsumerLiters) / Math.max(1, s.totalSuppliedLiters)) * 100;

      if (flowDev >= th.flowSpikePct) {
        diags.push({
          sensorId: s.sensorId,
          zoneName: s.zoneName,
          category: 'Flow Spike',
          severity: flowDev >= th.flowSpikePct + 8 ? 'critical' : 'warning',
          headline: `Abnormal flow detected in ${s.zoneName.split('—')[0].trim()}.`,
          metricValue: `${s.flowRateLpm.toFixed(0)} L/min`,
          expectedRange: `< ${Math.round(s.baselineFlowLpm * (1 + th.flowSpikePct / 100))} L/min`,
          explanation: `Measured flow exceeds baseline by +${flowDev.toFixed(1)}% (threshold +${th.flowSpikePct}%).`,
          recommendedAction: 'Inspect branch trunk for burst or unauthorized draw.',
        });
      }
      if (flowDev <= -th.flowDropPct) {
        diags.push({
          sensorId: s.sensorId,
          zoneName: s.zoneName,
          category: 'Flow Drop',
          severity: 'warning',
          headline: `Unusual flow reduction at ${s.sensorId}`,
          metricValue: `${s.flowRateLpm.toFixed(0)} L/min`,
          expectedRange: `> ${Math.round(s.baselineFlowLpm * (1 - th.flowDropPct / 100))} L/min`,
          explanation: `Flow fell ${Math.abs(flowDev).toFixed(1)}% below nominal baseline.`,
          recommendedAction: 'Check upstream isolation valve throttling or supply curtailment.',
        });
      }
      if (presDrop >= th.pressureDropPct) {
        const lineName = s.pipelineId === 'PIPE-03' ? 'Distribution Line 03' : s.pipelineId;
        diags.push({
          sensorId: s.sensorId,
          zoneName: s.zoneName,
          category: 'Pressure Drop',
          severity: 'critical',
          headline: `Pressure variation observed in ${lineName}.`,
          metricValue: `${s.pressureBar.toFixed(2)} bar`,
          expectedRange: `> ${(s.baselinePressureBar * (1 - th.pressureDropPct / 100)).toFixed(2)} bar`,
          explanation: `Line pressure fell ${presDrop.toFixed(1)}% below ${s.baselinePressureBar.toFixed(2)} bar nominal head.`,
          recommendedAction: 'Perform acoustic leak survey along Distribution Line 03.',
        });
      }
      if (nrwPct >= th.unaccountedLossPct) {
        diags.push({
          sensorId: s.sensorId,
          zoneName: s.zoneName,
          category: 'Non-Revenue Water Loss',
          severity: 'critical',
          headline: `Possible water loss identified in ${s.zoneName.split('—')[0].trim()}. Inspection recommended.`,
          metricValue: `${nrwPct.toFixed(1)}% unaccounted`,
          expectedRange: `< ${th.unaccountedLossPct}% NRW`,
          explanation: `Supplied vs metered consumer volume shows ${nrwPct.toFixed(1)}% unexplained loss.`,
          recommendedAction: 'Schedule night minimum-flow step test and inspect sub-meters.',
        });
      }
    });
    return diags;
  }

  const INDIA_MAINLAND_POLY = [
    [68.18, 23.65], [68.95, 22.25], [70.12, 20.85], [72.18, 21.65], [72.75, 19.05],
    [73.32, 16.95], [74.12, 14.82], [74.85, 12.87], [76.25, 9.95], [77.54, 8.08],
    [78.95, 9.28], [79.85, 11.93], [80.28, 13.08], [80.18, 15.85], [82.25, 16.98],
    [83.32, 17.72], [85.85, 19.8], [87.05, 21.48], [88.35, 21.65], [88.95, 22.95],
    [88.15, 25.15], [88.12, 26.65], [89.85, 26.75], [91.75, 26.15], [92.85, 25.15],
    [92.95, 22.85], [93.95, 24.75], [95.25, 26.85], [97.35, 28.15], [95.15, 29.15],
    [92.15, 27.95], [88.65, 27.95], [88.05, 27.15], [85.15, 26.65], [81.15, 28.65],
    [79.05, 30.85], [78.45, 32.55], [79.45, 34.45], [77.55, 35.65], [74.65, 36.85],
    [73.15, 34.35], [74.15, 32.75], [73.85, 30.25], [70.55, 27.95], [69.55, 26.85],
    [70.95, 24.65], [68.45, 24.15],
  ];

  const INDIA_WATER_HOTSPOTS = [
    { id: 'IND-BUTIBORI', name: 'Butibori / Nagpur', state: 'Maharashtra', lat: 20.922, lng: 78.997, stressIndex: 64, demandMld: 12.15, isPrimaryDemo: true, summary: 'AquaCity AI Municipal Pilot • Wena / Wainganga Sub-Basin', villages: [{ name: 'Gumgaon', lat: 20.955, lng: 79.028 }, { name: 'Takalghat', lat: 20.892, lng: 78.965 }, { name: 'Bori', lat: 20.916, lng: 78.972 }, { name: 'Seldoh', lat: 20.848, lng: 78.932 }, { name: 'Borkhedi', lat: 20.874, lng: 79.018 }] },
    { id: 'IND-DELHI', name: 'Delhi NCR', state: 'Delhi', lat: 28.6139, lng: 77.209, stressIndex: 92, demandMld: 4540, summary: 'Yamuna Basin urban thermal & peak load', villages: [{ name: 'Najafgarh', lat: 28.609, lng: 76.985 }, { name: 'Narela', lat: 28.853, lng: 77.092 }, { name: 'Alipur', lat: 28.798, lng: 77.133 }, { name: 'Bawana', lat: 28.799, lng: 77.035 }] },
    { id: 'IND-MUMBAI', name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, stressIndex: 68, demandMld: 3950, summary: 'Bhatsa, Tansa & Vaitarna coastal reservoir network', villages: [{ name: 'Madh', lat: 19.138, lng: 72.794 }, { name: 'Manori', lat: 19.205, lng: 72.785 }, { name: 'Gorai', lat: 19.242, lng: 72.789 }, { name: 'Uttan', lat: 19.277, lng: 72.792 }] },
    { id: 'IND-BENGALURU', name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946, stressIndex: 86, demandMld: 2150, summary: 'Cauvery pumping grid & Deccan plateau lakes', villages: [{ name: 'Yelahanka', lat: 13.101, lng: 77.596 }, { name: 'Devanahalli', lat: 13.247, lng: 77.713 }, { name: 'Anekal', lat: 12.711, lng: 77.696 }, { name: 'Hoskote', lat: 13.071, lng: 77.798 }] },
    { id: 'IND-HYD', name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, stressIndex: 74, demandMld: 2040, summary: 'Godavari-Krishna trunk grid & Osman Sagar', villages: [{ name: 'Shamshabad', lat: 17.261, lng: 78.396 }, { name: 'Patancheru', lat: 17.532, lng: 78.264 }, { name: 'Ghatkesar', lat: 17.448, lng: 78.681 }, { name: 'Medchal', lat: 17.629, lng: 78.481 }] },
    { id: 'IND-CHENNAI', name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, stressIndex: 81, demandMld: 1200, summary: 'Chembarambakkam & Red Hills coastal network', villages: [{ name: 'Poonamallee', lat: 13.047, lng: 80.095 }, { name: 'Minjur', lat: 13.279, lng: 80.261 }, { name: 'Sriperumbudur', lat: 12.967, lng: 79.941 }, { name: 'Kelambakkam', lat: 12.785, lng: 80.221 }] },
    { id: 'IND-KOLKATA', name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639, stressIndex: 52, demandMld: 1850, summary: 'Hooghly / Ganga lower delta river intake', villages: [{ name: 'Baruipur', lat: 22.365, lng: 88.431 }, { name: 'Sonarpur', lat: 22.441, lng: 88.43 }, { name: 'Bhangar', lat: 22.502, lng: 88.613 }, { name: 'Singur', lat: 22.811, lng: 88.234 }] },
    { id: 'IND-AHMEDABAD', name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714, stressIndex: 83, demandMld: 1580, summary: 'Sabarmati & Narmada canal bulk supply', villages: [{ name: 'Sanand', lat: 22.992, lng: 72.381 }, { name: 'Dholka', lat: 22.724, lng: 72.441 }, { name: 'Bavla', lat: 22.828, lng: 72.366 }, { name: 'Adalaj', lat: 23.167, lng: 72.581 }] },
    { id: 'IND-PUNE', name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, stressIndex: 71, demandMld: 1620, summary: 'Khadakwasla & Panshet basin grid', villages: [{ name: 'Khadakwasla', lat: 18.441, lng: 73.767 }, { name: 'Hinjewadi', lat: 18.591, lng: 73.739 }, { name: 'Wagholi', lat: 18.581, lng: 73.979 }, { name: 'Uruli Kanchan', lat: 18.486, lng: 74.14 }] },
    { id: 'IND-SURAT', name: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311, stressIndex: 66, demandMld: 1490, summary: 'Tapi barrage & Ukai dam supply', villages: [{ name: 'Hazira', lat: 21.102, lng: 72.648 }, { name: 'Kamrej', lat: 21.269, lng: 72.959 }, { name: 'Olpad', lat: 21.337, lng: 72.752 }, { name: 'Bardoli', lat: 21.121, lng: 73.112 }] },
    { id: 'IND-JAIPUR', name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, stressIndex: 89, demandMld: 620, summary: 'Bisalpur reservoir transfer & arid balancing', villages: [{ name: 'Amer', lat: 26.985, lng: 75.851 }, { name: 'Sanganer', lat: 26.819, lng: 75.788 }, { name: 'Chomu', lat: 27.162, lng: 75.721 }, { name: 'Bassi', lat: 26.843, lng: 76.048 }] },
    { id: 'IND-LUCKNOW', name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, stressIndex: 77, demandMld: 940, summary: 'Gomti intake & Sharda canal grid', villages: [{ name: 'Kakori', lat: 26.876, lng: 80.793 }, { name: 'Mohanlalganj', lat: 26.678, lng: 80.985 }, { name: 'Malihabad', lat: 26.919, lng: 80.713 }] },
    { id: 'IND-VARANASI', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739, stressIndex: 69, demandMld: 540, summary: 'Middle Ganga riverfront intake', villages: [{ name: 'Sarnath', lat: 25.376, lng: 83.022 }, { name: 'Ramnagar', lat: 25.271, lng: 83.029 }, { name: 'Chiraigaon', lat: 25.373, lng: 83.077 }] },
    { id: 'IND-BHOPAL', name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126, stressIndex: 61, demandMld: 510, summary: 'Bhojtal Upper Lake & Kolar dam', villages: [{ name: 'Berasia', lat: 23.635, lng: 77.434 }, { name: 'Kolar', lat: 23.162, lng: 77.418 }, { name: 'Ratibad', lat: 23.175, lng: 77.274 }] },
    { id: 'IND-INDORE', name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, stressIndex: 75, demandMld: 640, summary: 'Narmada-Kshipra & Yashwant Sagar', villages: [{ name: 'Mhow', lat: 22.552, lng: 75.756 }, { name: 'Sanwer', lat: 22.971, lng: 75.829 }, { name: 'Rau', lat: 22.639, lng: 75.813 }] },
    { id: 'IND-PATNA', name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376, stressIndex: 63, demandMld: 680, summary: 'Ganga-Sone confluence alluvial basin', villages: [{ name: 'Danapur', lat: 25.635, lng: 85.046 }, { name: 'Bihta', lat: 25.556, lng: 84.868 }, { name: 'Fatuha', lat: 25.509, lng: 85.308 }] },
    { id: 'IND-BHUBANESWAR', name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245, stressIndex: 55, demandMld: 430, summary: 'Mahanadi-Kuakhai 24x7 metered grid', villages: [{ name: 'Pipili', lat: 20.114, lng: 85.833 }, { name: 'Jatni', lat: 20.159, lng: 85.708 }, { name: 'Balianta', lat: 20.275, lng: 85.915 }] },
    { id: 'IND-VISAKHAPATNAM', name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185, stressIndex: 69, demandMld: 590, summary: 'Polavaram-Yeleru & Meghadrigedda', villages: [{ name: 'Bheemunipatnam', lat: 17.89, lng: 83.452 }, { name: 'Pendurthi', lat: 17.813, lng: 83.204 }, { name: 'Anakapalle', lat: 17.691, lng: 83.004 }] },
    { id: 'IND-KOCHI', name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, stressIndex: 48, demandMld: 410, summary: 'Periyar river intake & backwaters', villages: [{ name: 'Aluva', lat: 10.107, lng: 76.357 }, { name: 'Chellanam', lat: 9.797, lng: 76.277 }, { name: 'Kumbalangi', lat: 9.866, lng: 76.283 }] },
    { id: 'IND-GUWAHATI', name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, stressIndex: 49, demandMld: 390, summary: 'Brahmaputra intake & hill-zone pumping', villages: [{ name: 'Sualkuchi', lat: 26.169, lng: 91.573 }, { name: 'Hajo', lat: 26.245, lng: 91.525 }, { name: 'Sonapur', lat: 26.118, lng: 91.976 }] },
    { id: 'IND-CHANDIGARH', name: 'Chandigarh', state: 'Chandigarh / Punjab', lat: 30.7333, lng: 76.7794, stressIndex: 72, demandMld: 440, summary: 'Bhakra main line Kajauli waterworks', villages: [{ name: 'Mullanpur', lat: 30.793, lng: 76.722 }, { name: 'Zirakpur', lat: 30.642, lng: 76.817 }, { name: 'Kharar', lat: 30.746, lng: 76.647 }] },
    { id: 'IND-SRINAGAR', name: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lng: 74.7973, stressIndex: 44, demandMld: 360, summary: 'Jhelum watershed & Dal-Nigeen catchment', villages: [{ name: 'Pampore', lat: 34.018, lng: 74.922 }, { name: 'Ganderbal', lat: 34.226, lng: 74.778 }, { name: 'Budgam', lat: 34.02, lng: 74.718 }] },
    { id: 'IND-DEHRADUN', name: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322, stressIndex: 57, demandMld: 290, summary: 'Upper Ganga spring & Song river recharge', villages: [{ name: 'Sahaspur', lat: 30.388, lng: 77.807 }, { name: 'Doiwala', lat: 30.176, lng: 78.119 }, { name: 'Vikasnagar', lat: 30.469, lng: 77.775 }] },
    { id: 'IND-RANCHI', name: 'Ranchi', state: 'Jharkhand', lat: 23.3441, lng: 85.3096, stressIndex: 62, demandMld: 310, summary: 'Subarnarekha Getalsud & Kanke Dam', villages: [{ name: 'Kanke', lat: 23.434, lng: 85.321 }, { name: 'Ormanjhi', lat: 23.479, lng: 85.468 }, { name: 'Namkum', lat: 23.321, lng: 85.374 }] },
    { id: 'IND-RAIPUR', name: 'Raipur', state: 'Chhattisgarh', lat: 21.2514, lng: 81.6296, stressIndex: 60, demandMld: 420, summary: 'Mahanadi-Kharun & Ravishankar Sagar', villages: [{ name: 'Abhanpur', lat: 21.059, lng: 81.747 }, { name: 'Arang', lat: 21.196, lng: 81.969 }, { name: 'Dharsiwa', lat: 21.404, lng: 81.652 }] },
    { id: 'IND-PANAJI', name: 'Panaji', state: 'Goa', lat: 15.4909, lng: 73.8278, stressIndex: 43, demandMld: 185, summary: 'Mandovi-Selaulim reservoir & Konkan coast', villages: [{ name: 'Old Goa', lat: 15.502, lng: 73.912 }, { name: 'Calangute', lat: 15.544, lng: 73.755 }, { name: 'Aldona', lat: 15.59, lng: 73.873 }] },
    { id: 'IND-IMPHAL', name: 'Imphal', state: 'Manipur', lat: 24.817, lng: 93.9368, stressIndex: 46, demandMld: 140, summary: 'Loktak-Imphal river catchment', villages: [{ name: 'Moirang', lat: 24.502, lng: 93.776 }, { name: 'Thoubal', lat: 24.636, lng: 93.997 }, { name: 'Bishnupur', lat: 24.609, lng: 93.777 }] },
    { id: 'IND-SHILLONG', name: 'Shillong', state: 'Meghalaya', lat: 25.5788, lng: 91.8933, stressIndex: 38, demandMld: 120, summary: 'Umiam lake & Khasi Hills high rainfall', villages: [{ name: 'Sohra (Cherrapunji)', lat: 25.27, lng: 91.732 }, { name: 'Mawlynnong', lat: 25.202, lng: 91.916 }, { name: 'Smit', lat: 25.512, lng: 91.958 }] },
  ];

  const INDIA_WATER_WEALTH = {
    nationalBudget: [
      { metric: 'Total Geographical Area of India', value: '328.74', unit: 'Mha', source: 'India-WRIS / CWC', notes: '2.4% of world area supporting ~17.1-18% of world population' },
      { metric: 'Share of Global Freshwater Resources', value: '~4.0', unit: '%', source: 'India-WRIS / MoJS', notes: 'Mean annual rainfall ~1,160-1,215 mm' },
      { metric: 'Average Annual Precipitation', value: '4,000', unit: 'BCM / year', source: 'CWC / India-WRIS', notes: 'Rain + snowfall across India' },
      { metric: 'Average Annual Natural River Runoff', value: '1,869', unit: 'BCM / year', source: 'CWC (NCIWRD)', notes: 'Recent space-input reassessment ~1,999.2 BCM' },
      { metric: 'Total Utilizable Water Resources', value: '1,123', unit: 'BCM / year', source: 'CWC / CGWB', notes: '690 BCM Surface + 433 BCM Replenishable Groundwater' },
      { metric: 'Created Live Reservoir Storage', value: '~257.8', unit: 'BCM', source: 'CWC RSMS', notes: '150-155 major CWC tracked reservoirs hold ~178.7-180.8 BCM' },
    ],
    perCapitaTrend: [
      { year: '1951', perCapitaM3: 5177, status: 'Water Abundant' },
      { year: '2001', perCapitaM3: 1820, status: 'Near Stress (1,700 m3 threshold)' },
      { year: '2011', perCapitaM3: 1545, status: 'Water-Stressed' },
      { year: '2025 (Proj.)', perCapitaM3: 1341, status: 'Water-Stressed' },
      { year: '2050 (Proj.)', perCapitaM3: 1140, status: 'Approaching Scarcity (1,000 m3)' },
    ],
    sectoralDemandBcm: [
      { sector: 'Irrigation (Agriculture)', y2010: 557, y2025: 611, y2050: 807 },
      { sector: 'Drinking / Domestic', y2010: 43, y2025: 62, y2050: 111 },
      { sector: 'Industry', y2010: 37, y2025: 67, y2050: 81 },
      { sector: 'Energy (Thermal & Hydro)', y2010: 19, y2025: 33, y2050: 70 },
      { sector: 'Others & Evaporation', y2010: 54, y2025: 70, y2050: 111 },
    ],
    riverBasins: [
      { basin: 'Brahmaputra, Barak & Others', surfaceBcm: 585.6, groundBcm: 26.55, status: 'Water Rich' },
      { basin: 'Ganga', surfaceBcm: 525.02, groundBcm: 170.99, status: 'Moderate' },
      { basin: 'West Flowing (Tadri to Kanyakumari)', surfaceBcm: 113.53, groundBcm: null, status: 'Water Rich' },
      { basin: 'Godavari (incl. Wainganga / Butibori)', surfaceBcm: 110.54, groundBcm: 40.65, status: 'Moderate' },
      { basin: 'Krishna', surfaceBcm: 78.12, groundBcm: 26.41, status: 'Stressed' },
      { basin: 'Indus (up to Border)', surfaceBcm: 73.31, groundBcm: 26.49, status: 'Stressed' },
      { basin: 'Mahanadi', surfaceBcm: 66.88, groundBcm: 16.46, status: 'Moderate' },
      { basin: 'Narmada', surfaceBcm: 45.64, groundBcm: null, status: 'Moderate' },
      { basin: 'Cauvery (Kaveri)', surfaceBcm: 21.36, groundBcm: null, status: 'Deficit' },
      { basin: 'Mahi', surfaceBcm: 11.02, groundBcm: null, status: 'Stressed' },
      { basin: 'Sabarmati', surfaceBcm: 3.81, groundBcm: null, status: 'Deficit' },
    ],
    majorReservoirs: [
      { name: 'Nagarjuna Sagar', state: 'Telangana / AP', river: 'Krishna', capacityBcm: 11.56, lat: 16.576, lng: 79.313 },
      { name: 'Bhakra (Gobind Sagar)', state: 'HP / Punjab', river: 'Sutlej', capacityBcm: 6.23, lat: 31.411, lng: 76.433 },
      { name: 'Hirakud Reservoir', state: 'Odisha', river: 'Mahanadi', capacityBcm: 5.38, lat: 21.57, lng: 83.871 },
      { name: 'Koyna (Shivsagar)', state: 'Maharashtra', river: 'Koyna', capacityBcm: 2.8, lat: 17.401, lng: 73.751 },
    ],
    nwdpWaterSector: [
      { category: 'Availability', title: 'Population vs Freshwater Share', headlineMetric: '>17% Pop / 4% Water', detail: 'India supports over 17% of the global population with only 4% of renewable water resources.' },
      { category: 'Storage & Variability', title: 'Monsoon Concentration (Storage Need)', headlineMetric: '50% Rain in 15 Days', detail: '50% of precipitation falls in 15 days and >75% of river flow occurs in 4 months, creating urgent reservoir storage needs.' },
      { category: 'Usage', title: 'Multi-Sectoral Demand Surge', headlineMetric: 'Irrigation • Energy • Urban', detail: 'Demand pressure from urban growth, energy, industry, and irrigated crops plus drinking-water & sanitation targets.' },
      { category: 'Wastage & Loss', title: 'Untreated Wastewater & Pollution Loss', headlineMetric: 'Effluent & Quality Loss', detail: 'Inadequate wastewater treatment and discharge of untreated sewage/effluents contaminate streams and groundwater.' },
      { category: 'Wastage & Loss', title: 'Flood Spill & Drought Deficit Cycles', headlineMetric: 'Floods & Droughts', detail: 'Seasonal runoff losses via floods and dry-season drought stress degrade ecosystems and usable reserves.' },
      { category: 'Storage & Variability', title: 'NWDP Federated Repository', headlineMetric: '574 Official Datasets', detail: 'NWIC National Water Data Portal aggregates CWC, CGWB, IMD, CPCB, and State water datasets.' },
    ],
    nwdp2026Telemetry: [
      { station: 'Pench Reservoir (Ramtek)', agency: 'CWC', state: 'Maharashtra', district: 'Nagpur', basin: 'Godavari', observedAt: '14-10-2026 08:00', levelM: 481.08 },
      { station: 'Totladoh Reservoir', agency: 'Maharashtra SW', state: 'Maharashtra', district: 'Nagpur', basin: 'Godavari', observedAt: '14-10-2026 13:00', levelM: 481.088 },
    ],
  };

  window.AquaCityEngine = {
    STORAGE_KEY,
    DEMO_ZONES,
    DEMO_RESERVOIRS,
    DEMO_PIPELINES,
    DEMO_SENSORS,
    INDIA_MAINLAND_POLY,
    INDIA_WATER_HOTSPOTS,
    INDIA_WATER_WEALTH,
    buildHourlySeries,
    createInitialState,
    computeSmartAllocations,
    computeCityForecast,
    evaluateAnomalies,
  };
})();
