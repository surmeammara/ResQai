import { 
  RiskZone, 
  Incident, 
  SOSRequest, 
  RescueTeam, 
  Facility, 
  DisasterAlert, 
  EarlyWarning, 
  VerificationReport, 
  NotificationItem 
} from '../types/crisis';

// Base map center: Maharashtra (Mumbai, Pune, Konkan & River Basins)
export const MAP_CENTER = {
  lat: 19.0760,
  lng: 72.8777,
  zoom: 12,
  regionName: 'Maharashtra State (Mumbai, Pune, Konkan & River Basins)'
};

export const INITIAL_RISK_ZONES: RiskZone[] = [
  // Maharashtra Risk Zones
  {
    id: 'zone-mh-1',
    name: 'Mumbai Mithi River Basin (Maharashtra)',
    hazardType: 'Flash Flood',
    riskLevel: 'CRITICAL',
    center: [19.0728, 72.8797],
    radiusKm: 3.5,
    description: 'Mithi river cresting 1.3m over critical danger mark near Kurla bridge. High tide alert active.',
    affectedPopulation: 125000,
    waterLevelOrMetric: 'Mithi Level: 4.8m (Danger: 3.5m)',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-2',
    name: 'Western Ghats / Chiplun Valley (Maharashtra)',
    hazardType: 'Landslide',
    riskLevel: 'HIGH',
    center: [17.5323, 73.5186],
    radiusKm: 4.0,
    description: 'Steep hill slopes saturated at 96%. Mudflows encroaching Vashishti river bank and NH-66 corridor.',
    affectedPopulation: 38000,
    waterLevelOrMetric: 'Soil Saturation: 96%',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-3',
    name: 'Pune Mutha River Drainage (Maharashtra)',
    hazardType: 'Flood',
    riskLevel: 'MODERATE',
    center: [18.4967, 73.8322],
    radiusKm: 3.2,
    description: 'Khadakwasla Dam discharge at 28,000 cusecs. Low-lying roads and societies along Sinhagad road experiencing 0.8m water.',
    affectedPopulation: 75000,
    waterLevelOrMetric: 'Dam Discharge: 28k cusecs',
    evacuationStatus: 'Voluntary Advisory'
  },
  {
    id: 'zone-mh-4',
    name: 'Kolhapur Panchganga Basin (Maharashtra)',
    hazardType: 'Flood',
    riskLevel: 'HIGH',
    center: [16.7050, 74.2433],
    radiusKm: 3.8,
    description: 'Panchganga river crossed warning mark (43.5 ft). Rajaram barrage submerged.',
    affectedPopulation: 45000,
    waterLevelOrMetric: 'River Stage: 43.5 ft',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-5',
    name: 'Nashik Godavari River & Ramkund (Maharashtra)',
    hazardType: 'Flash Flood',
    riskLevel: 'HIGH',
    center: [19.9975, 73.7898],
    radiusKm: 3.5,
    description: 'Gangapur dam releasing 18,500 cusecs water into Godavari. Ramkund temples and ghats submerged.',
    affectedPopulation: 42000,
    waterLevelOrMetric: 'Godavari Flow: 18.5k cusecs',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-6',
    name: 'Raigad Mahad Savitri River Basin (Maharashtra)',
    hazardType: 'Flash Flood',
    riskLevel: 'CRITICAL',
    center: [18.0827, 73.4217],
    radiusKm: 4.2,
    description: 'Savitri river crossed danger mark at Mahad. Water logging up to 4 feet in market and residential areas.',
    affectedPopulation: 32000,
    waterLevelOrMetric: 'Savitri River: 8.5m (Danger: 7.0m)',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-7',
    name: 'Nagpur Ambazari Lake & Nag River (Maharashtra)',
    hazardType: 'Flood',
    riskLevel: 'HIGH',
    center: [21.1307, 79.0435],
    radiusKm: 3.0,
    description: 'Ambazari lake overflowing into Nag river channel. Water entering Shankar Nagar, Verma Layout, and Corporation Colony.',
    affectedPopulation: 29000,
    waterLevelOrMetric: 'Lake Overflow: +1.2m',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-8',
    name: 'Thane Ghodbunder & Creek Coastal Belt (Maharashtra)',
    hazardType: 'Flood',
    riskLevel: 'MODERATE',
    center: [19.2183, 72.9781],
    radiusKm: 3.6,
    description: 'High tide combined with monsoon rainfall causing storm drain backflow along Ghodbunder Road.',
    affectedPopulation: 58000,
    waterLevelOrMetric: 'Water Level: 0.6m in underpasses',
    evacuationStatus: 'Voluntary Advisory'
  },
  // Maharashtra Earthquake Zones
  {
    id: 'zone-mh-eq-1',
    name: 'Koyna-Warna Fault Seismic Zone (Satara, Maharashtra)',
    hazardType: 'Earthquake',
    riskLevel: 'HIGH',
    center: [17.3980, 73.7480],
    radiusKm: 5.5,
    description: 'M5.4 seismic tremor recorded. Surface fissures and masonry cracks reported near Koynanagar. Aftershock monitoring active.',
    affectedPopulation: 34000,
    waterLevelOrMetric: 'Seismic Magnitude: 5.4 Richter (Depth 8km)',
    evacuationStatus: 'Voluntary Advisory'
  },
  {
    id: 'zone-mh-eq-2',
    name: 'Latur-Killari Faultline Seismic Belt (Maharashtra)',
    hazardType: 'Earthquake',
    riskLevel: 'MODERATE',
    center: [18.0500, 76.5800],
    radiusKm: 6.0,
    description: 'Deep tectonic friction tremors detected. Precautionary structural inspection of schools and stone houses in progress.',
    affectedPopulation: 28000,
    waterLevelOrMetric: 'Tremor Activity: 4.1 Richter',
    evacuationStatus: 'Shelter in Place'
  },
  // Maharashtra Fire Zones
  {
    id: 'zone-mh-fire-1',
    name: 'Taloja MIDC Industrial Chemical Fire Zone (Navi Mumbai, Maharashtra)',
    hazardType: 'Building Fire',
    riskLevel: 'CRITICAL',
    center: [19.0700, 73.1100],
    radiusKm: 4.0,
    description: 'Major commercial chemical solvent blaze. Heavy toxic black smoke plume drifting across nearby residential sectors. 14 fire tenders on scene.',
    affectedPopulation: 46000,
    waterLevelOrMetric: 'Smoke Cloud: 4.0km SW Spread',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-fire-2',
    name: 'Khandala Ghats Forest & Brush Fire (Western Ghats, Maharashtra)',
    hazardType: 'Wildfire',
    riskLevel: 'HIGH',
    center: [18.7500, 73.3700],
    radiusKm: 4.5,
    description: 'Fast-spreading hillside forest fire near Mumbai-Pune Expressway. Heavy smoke reducing highway visibility to under 50 meters.',
    affectedPopulation: 16000,
    waterLevelOrMetric: 'Fire Spread: 1.5 km/hr uphill',
    evacuationStatus: 'Voluntary Advisory'
  },
  {
    id: 'zone-mh-fire-3',
    name: 'Bandra-Kurla Complex (BKC) Commercial High-Rise Fire (Mumbai, Maharashtra)',
    hazardType: 'Building Fire',
    riskLevel: 'HIGH',
    center: [19.0650, 72.8680],
    radiusKm: 1.8,
    description: 'Electrical duct fire on 12th floor of commercial glass building. Fire brigade hydraulic turntable ladders rescuing upper floor occupants.',
    affectedPopulation: 9500,
    waterLevelOrMetric: 'Floors Affected: 12-14',
    evacuationStatus: 'Mandatory Evacuation'
  },
  // Maharashtra Other Hazards (Landslides & Coastal Storms)
  {
    id: 'zone-mh-other-1',
    name: 'Irshalwadi / Khalapur Landslide Danger Zone (Raigad, Maharashtra)',
    hazardType: 'Landslide',
    riskLevel: 'CRITICAL',
    center: [18.9100, 73.2300],
    radiusKm: 3.5,
    description: 'Saturated hillside mudflow encroaching village approach routes. NDRF canine search teams and earthmovers clearing access.',
    affectedPopulation: 12000,
    waterLevelOrMetric: 'Soil Saturation: 98%',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-mh-other-2',
    name: 'Konkan Coastal Severe Cyclonic Gale Zone (Alibaug, Maharashtra)',
    hazardType: 'Severe Storm',
    riskLevel: 'HIGH',
    center: [18.6410, 72.8720],
    radiusKm: 6.0,
    description: 'Coastal cyclonic squalls with 105 km/h gale gusts. Massive 4.5-meter sea waves breaching coastal seawalls.',
    affectedPopulation: 41000,
    waterLevelOrMetric: 'Wind Speed: 105 km/h, Surge: 4.5m',
    evacuationStatus: 'Voluntary Advisory'
  },
  // Metro Valley Reference Zones
  {
    id: 'zone-1',
    name: 'North Delta River Basin (Zone A)',
    hazardType: 'Flash Flood',
    riskLevel: 'CRITICAL',
    center: [34.0680, -118.2320],
    radiusKm: 3.2,
    description: 'River crest 2.8m above flood stage. Severe levee seepage observed at Mile Marker 14.',
    affectedPopulation: 42500,
    waterLevelOrMetric: 'Stage 6.4m (+2.8m overspill)',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-2',
    name: 'Eastern Hillside Escarpment (Zone B)',
    hazardType: 'Landslide',
    riskLevel: 'HIGH',
    center: [34.0850, -118.2010],
    radiusKm: 2.5,
    description: 'High soil moisture saturation (94%). Deep tension fissures identified on Ridge Highway.',
    affectedPopulation: 18200,
    waterLevelOrMetric: 'Soil Saturation: 94%',
    evacuationStatus: 'Mandatory Evacuation'
  },
  {
    id: 'zone-3',
    name: 'Central Lowlands Urban Drainage (Zone C)',
    hazardType: 'Flood',
    riskLevel: 'MODERATE',
    center: [34.0380, -118.2580],
    radiusKm: 4.0,
    description: 'Storm culvert capacity at 88%. Street-level pooling up to 0.7m in underpasses.',
    affectedPopulation: 65000,
    waterLevelOrMetric: 'Culvert Load: 88%',
    evacuationStatus: 'Voluntary Advisory'
  },
  {
    id: 'zone-4',
    name: 'South Industrial Refinery Sector (Zone D)',
    hazardType: 'Industrial Hazmat',
    riskLevel: 'HIGH',
    center: [34.0150, -118.2150],
    radiusKm: 2.8,
    description: 'Floodwaters encroached chemical storage depot. Perimeter containment barrier deployed.',
    affectedPopulation: 12400,
    waterLevelOrMetric: 'Water Incursion: 0.9m',
    evacuationStatus: 'Shelter in Place'
  }
];

export const INITIAL_INCIDENTS: Incident[] = [
  // Maharashtra Incidents
  {
    id: 'inc-mh-101',
    title: 'Mithi River Overflows at LBS Marg & Kurla',
    hazardType: 'Flash Flood',
    severity: 'CRITICAL',
    location: {
      lat: 19.0715,
      lng: 72.8770,
      address: 'LBS Marg & Kurla Railway Subway, Mumbai, Maharashtra',
      district: 'Mumbai Suburban'
    },
    description: '3.5 feet of swirling floodwater on LBS Marg. 4 BEST buses stranded. NDRF motorized boats operating.',
    reportedAt: '15 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 38,
    roadsBlocked: ['LBS Marg (Both Ways)', 'Kurla Station West Subway', 'SCLR Link Road Slipway']
  },
  {
    id: 'inc-mh-102',
    title: 'Vashishti River Flooding & Chiplun Market Inundation',
    hazardType: 'Flash Flood',
    severity: 'HIGH',
    location: {
      lat: 17.5350,
      lng: 73.5150,
      address: 'Old Bazaar & Vashishti River Ghat, Chiplun, Maharashtra',
      district: 'Ratnagiri'
    },
    description: 'Water rising up to 5 feet in market area. Shopkeepers and residents relocated to upper floors.',
    reportedAt: '35 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 64,
    roadsBlocked: ['Chiplun-Guhagar Road', 'Old Vashishti Bridge']
  },
  {
    id: 'inc-mh-103',
    title: 'Sinhagad Road Basement Waterlogging & Tree Fall',
    hazardType: 'Flood',
    severity: 'MODERATE',
    location: {
      lat: 18.4930,
      lng: 73.8300,
      address: 'Sinhagad Road along Mutha River Bank, Pune, Maharashtra',
      district: 'Pune City'
    },
    description: 'Khadakwasla Dam discharge entered residential societies along riverside. Fire brigade pumping water.',
    reportedAt: '50 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 22,
    roadsBlocked: ['Sinhagad Riverside Road (Partial)']
  },
  {
    id: 'inc-mh-104',
    title: 'Panchganga River Flood & Rajaram Barrage Closure',
    hazardType: 'Flood',
    severity: 'HIGH',
    location: {
      lat: 16.7080,
      lng: 74.2410,
      address: 'Rajaram Barrage & Shivaji Bridge, Kolhapur, Maharashtra',
      district: 'Kolhapur'
    },
    description: 'Water level crossed 43.5 ft danger mark. 8 villages cut off. SDRF boats deployed.',
    reportedAt: '1 hr ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 85,
    roadsBlocked: ['Kolhapur-Panhala Highway (Low spots)', 'Rajaram Barrage Road']
  },
  {
    id: 'inc-mh-105',
    title: 'Godavari River Surge & Ramkund Temples Submerged',
    hazardType: 'Flash Flood',
    severity: 'HIGH',
    location: {
      lat: 19.9980,
      lng: 73.7910,
      address: 'Panchavati & Ramkund Ghats, Nashik, Maharashtra',
      district: 'Nashik'
    },
    description: 'Gangapur dam discharge of 18,500 cusecs flooded riverbanks and small temples. Warning sirens active.',
    reportedAt: '1 hr 10 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 45,
    roadsBlocked: ['Gadavari Riverfront Road', 'Victoria Bridge Access']
  },
  {
    id: 'inc-mh-106',
    title: 'Savitri River High Water & Mahad Bazaar Flooding',
    hazardType: 'Flash Flood',
    severity: 'CRITICAL',
    location: {
      lat: 18.0830,
      lng: 73.4220,
      address: 'Old Bazaar & Savitri Riverfront, Mahad, Raigad, Maharashtra',
      district: 'Raigad'
    },
    description: 'River water entered lower markets up to 4 feet. Evacuation to municipal schools under way.',
    reportedAt: '20 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 52,
    roadsBlocked: ['Mahad Bypass Bridge', 'Fish Market Lane']
  },
  // Maharashtra Earthquake Incidents
  {
    id: 'inc-mh-eq-1',
    title: 'Koynanagar M5.4 Earthquake Tremor & Masonry Wall Collapse',
    hazardType: 'Earthquake',
    severity: 'HIGH',
    location: {
      lat: 17.3980,
      lng: 73.7480,
      address: 'Near Koyna Dam Colony & Market, Satara, Maharashtra',
      district: 'Satara'
    },
    description: 'M5.4 tremor caused cracks in 14 stone structures and partial roof collapse of a grain shed. SDRF search dogs deployed.',
    reportedAt: '12 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 68,
    roadsBlocked: ['Koyna-Helwak Ghat Link Road (Fallen Rocks)']
  },
  {
    id: 'inc-mh-eq-2',
    title: 'Mumbai Sion Flyover & Kurla Old Buildings Seismic Crack Check',
    hazardType: 'Earthquake',
    severity: 'MODERATE',
    location: {
      lat: 19.0400,
      lng: 72.8620,
      address: 'Sion Circle Flyover & LBS Marg Junction, Mumbai, Maharashtra',
      district: 'Mumbai'
    },
    description: 'Tremor felt across Central Mumbai. BMC structural engineers inspecting flyover expansion joints and older residential chawls.',
    reportedAt: '28 mins ago',
    status: 'CONTAINING',
    casualtiesReported: 0,
    peopleEvacuated: 30,
    roadsBlocked: ['Sion Flyover Southbound Ramp (Precautionary lane closure)']
  },
  // Maharashtra Fire Incidents
  {
    id: 'inc-mh-fire-1',
    title: 'Taloja MIDC Chemical Factory Reactor Fire & Smoke Plume',
    hazardType: 'Building Fire',
    severity: 'CRITICAL',
    location: {
      lat: 19.0720,
      lng: 73.1120,
      address: 'MIDC Phase II Industrial Belt, Taloja, Navi Mumbai, Maharashtra',
      district: 'Raigad'
    },
    description: 'Chemical solvent tank ignited. 14 fire tankers fighting blaze. Dense pungent chemical smoke spreading. Mask advisory issued.',
    reportedAt: '18 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 120,
    roadsBlocked: ['Taloja MIDC Road No. 12', 'Panvel-Mumbra Old Highway bypass']
  },
  {
    id: 'inc-mh-fire-2',
    title: 'Bandra-Kurla Complex (BKC) Tower 12th Floor Electrical Fire',
    hazardType: 'Building Fire',
    severity: 'HIGH',
    location: {
      lat: 19.0660,
      lng: 72.8690,
      address: 'G Block, Bandra-Kurla Complex, Mumbai, Maharashtra',
      district: 'Mumbai Suburban'
    },
    description: 'Electrical duct ignited on floor 12. 60-meter aerial snorkel ladder rescuing 8 trapped personnel. Internal fire sprinklers operating.',
    reportedAt: '30 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 85,
    roadsBlocked: ['BKC Avenue 3 West Wing']
  },
  {
    id: 'inc-mh-fire-3',
    title: 'Khandala Ghats Wildfire Spreading near Mumbai-Pune Expressway',
    hazardType: 'Wildfire',
    severity: 'HIGH',
    location: {
      lat: 18.7520,
      lng: 73.3720,
      address: 'Amrutanjan Point, Khandala Ghat, Western Ghats, Maharashtra',
      district: 'Pune'
    },
    description: 'Hillside forest brush fire driven by 40 km/h wind. Smoke drifting across expressway lanes. Highway police guiding convoy traffic.',
    reportedAt: '45 mins ago',
    status: 'CONTAINING',
    casualtiesReported: 0,
    peopleEvacuated: 18,
    roadsBlocked: ['Expressway Khandala Shoulder Lane']
  },
  // Maharashtra Other Hazard Incidents (Landslides & Heavy Storms)
  {
    id: 'inc-mh-other-1',
    title: 'Irshalwadi / Khalapur Hillside Landslide & Debris Slip',
    hazardType: 'Landslide',
    severity: 'CRITICAL',
    location: {
      lat: 18.9120,
      lng: 73.2320,
      address: 'Irshalgad Base, Khalapur, Raigad, Maharashtra',
      district: 'Raigad'
    },
    description: 'Torrential downpour dislodged 200 tonnes of mud and boulders. NDRF and local trekkers assisting village evacuation.',
    reportedAt: '35 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 74,
    roadsBlocked: ['Khalapur-Chowk Village Link Road']
  },
  // Metro Reference Incidents
  {
    id: 'inc-101',
    title: 'North Bridge Pier Inundation & Debris Dam',
    hazardType: 'Flash Flood',
    severity: 'CRITICAL',
    location: {
      lat: 34.0665,
      lng: -118.2280,
      address: 'North Expressway Bridge at Delta Creek',
      district: 'North Delta'
    },
    description: 'Submerged bridge approach with 3 commercial vehicles trapped. Water velocity 4.2 m/s.',
    reportedAt: '25 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 0,
    peopleEvacuated: 14,
    roadsBlocked: ['North Expressway (Both Directions)', 'Old Mill Road']
  },
  {
    id: 'inc-102',
    title: 'Ridge Highway Rockfall & Mud Barrier',
    hazardType: 'Landslide',
    severity: 'HIGH',
    location: {
      lat: 34.0890,
      lng: -118.1980,
      address: 'Mile Marker 8, Ridge Mountain Cut',
      district: 'East Escarpment'
    },
    description: '1,200 metric tons of mud and shale blocking arterial evacuation route. Secondary slide imminent.',
    reportedAt: '42 mins ago',
    status: 'ACTIVE',
    casualtiesReported: 1,
    peopleEvacuated: 35,
    roadsBlocked: ['Ridge Highway Route 9', 'Skyline Access Lane']
  },
  {
    id: 'inc-103',
    title: 'Submerged Residential Block & Power Grid Short',
    hazardType: 'Flood',
    severity: 'HIGH',
    location: {
      lat: 34.0450,
      lng: -118.2490,
      address: 'Maple & 5th Ave Lowland Block',
      district: 'Central Lowlands'
    },
    description: 'Basement inundation across 18 residential homes. Local transformer sparked, power cut for safety.',
    reportedAt: '1 hr ago',
    status: 'CONTAINING',
    casualtiesReported: 0,
    peopleEvacuated: 58,
    roadsBlocked: ['5th Ave from Maple to Willow']
  },
  {
    id: 'inc-104',
    title: 'Chemical Storage Perimeter Breach Alert',
    hazardType: 'Industrial Hazmat',
    severity: 'MODERATE',
    location: {
      lat: 34.0190,
      lng: -118.2190,
      address: 'Apex Chemical Terminal, Pier 4',
      district: 'South Industrial'
    },
    description: 'Secondary drainage overflow near solvent silos. Hazmat team deploying boom barriers.',
    reportedAt: '1 hr 15 mins ago',
    status: 'CONTAINING',
    casualtiesReported: 0,
    peopleEvacuated: 40,
    roadsBlocked: ['Terminal Road E']
  }
];

export const INITIAL_SOS_REQUESTS: SOSRequest[] = [
  // Maharashtra Emergency SOS Requests
  {
    id: 'SOS-MH-2026-101',
    emergencyType: 'Flood',
    peopleAffected: 6,
    assistanceRequired: 'Rescue',
    description: 'Mithi river water entered ground floor homes up to 4 feet. Two elderly persons and a child trapped on upper floor.',
    location: {
      lat: 19.0725,
      lng: 72.8790,
      address: 'Near Kranti Nagar & Kurla Railway Line, Mumbai, Maharashtra',
      district: 'Mumbai Suburban'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 98,
    aiPriorityRationale: 'Mithi river overflow + high tide lock. Vulnerable elderly and child trapped in fast-rising water.',
    status: 'IN PROGRESS',
    reporterName: 'Amol Kadam',
    phone: '+91 98201 44521',
    specialNeeds: 'Elderly grandfather needs wheelchair and oxygen support',
    assignedTeamId: 'team-ndrf-1',
    assignedTeamName: 'NDRF 5th Battalion (Maharashtra Rescue Wing)',
    assignedAt: '8 mins ago',
    timestamp: '15 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-MH-2026-102',
    emergencyType: 'Trapped',
    peopleAffected: 4,
    assistanceRequired: 'Rescue',
    description: 'Vashishti river water rushed into marketplace. Stranded on 2nd floor terrace of shop building.',
    location: {
      lat: 17.5340,
      lng: 73.5160,
      address: 'Old Bazaar Road, Chiplun, Ratnagiri, Maharashtra',
      district: 'Ratnagiri'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 94,
    aiPriorityRationale: 'Rapid flash flood inundation in narrow valley market. Access cut off by high water current.',
    status: 'RESCUE ASSIGNED',
    reporterName: 'Sanjay Salvi',
    phone: '+91 94220 88319',
    specialNeeds: 'Dry drinking water and phone battery low',
    assignedTeamId: 'team-sdrf-1',
    assignedTeamName: 'Maharashtra SDRF Ghats Search Unit',
    assignedAt: '14 mins ago',
    timestamp: '25 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-MH-2026-103',
    emergencyType: 'Medical',
    peopleAffected: 2,
    assistanceRequired: 'Medical',
    description: 'Ground floor flooded from Mutha river discharge. Stranded diabetic patient needs urgent insulin and evacuation.',
    location: {
      lat: 18.4950,
      lng: 73.8310,
      address: 'Anand Nagar, Sinhagad Road, Pune, Maharashtra',
      district: 'Pune City'
    },
    priority: 'HIGH',
    aiPriorityScore: 89,
    aiPriorityRationale: 'Time-sensitive medication required in waterlogged apartment with power cut.',
    status: 'UNDER REVIEW',
    reporterName: 'Pooja Kulkarni',
    phone: '+91 98902 11475',
    specialNeeds: 'Requires refrigerated insulin and medical ambulance transport',
    timestamp: '32 mins ago',
    verifiedByOfficer: false
  },
  {
    id: 'SOS-MH-2026-104',
    emergencyType: 'Flood',
    peopleAffected: 3,
    assistanceRequired: 'Evacuation',
    description: 'Panchganga river backwater submerged approach road. Farmhouse cut off with 5 cattle.',
    location: {
      lat: 16.7060,
      lng: 74.2420,
      address: 'Bapat Camp, Panchganga Riverbank, Kolhapur, Maharashtra',
      district: 'Kolhapur'
    },
    priority: 'HIGH',
    aiPriorityScore: 82,
    aiPriorityRationale: 'Islanded dwelling near rapidly rising barrage overflow.',
    status: 'REQUEST RECEIVED',
    reporterName: 'Vikas Patil',
    phone: '+91 97654 33210',
    specialNeeds: 'Help with livestock safety',
    timestamp: '48 mins ago',
    verifiedByOfficer: false
  },
  // Maharashtra Earthquake SOS Requests
  {
    id: 'SOS-MH-EQ-101',
    emergencyType: 'Earthquake',
    peopleAffected: 4,
    assistanceRequired: 'Rescue',
    description: 'Ground tremor caused masonry roof collapse in old colony. 2 people trapped under lightweight beam and bricks. Need extraction tools.',
    location: {
      lat: 17.3990,
      lng: 73.7490,
      address: 'Koyna Dam Colony Sector 3, Koynanagar, Satara, Maharashtra',
      district: 'Satara'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 97,
    aiPriorityRationale: 'Structural collapse from seismic tremor with conscious survivors trapped under debris. Rapid response mandatory.',
    status: 'IN PROGRESS',
    reporterName: 'Sunil Jadhav',
    phone: '+91 98221 55678',
    specialNeeds: 'Hydraulic spreader and search dog needed; 1 person with leg injury',
    assignedTeamId: 'team-sdrf-1',
    assignedTeamName: 'Maharashtra SDRF Search & Rescue Wing',
    assignedAt: '5 mins ago',
    timestamp: '18 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-MH-EQ-102',
    emergencyType: 'Earthquake',
    peopleAffected: 5,
    assistanceRequired: 'Evacuation',
    description: 'Deep wall cracks and tilted staircase in 3-story residential chawl following tremor. Residents afraid to descend.',
    location: {
      lat: 19.0410,
      lng: 72.8630,
      address: 'Near Sion Station East, Mumbai, Maharashtra',
      district: 'Mumbai'
    },
    priority: 'HIGH',
    aiPriorityScore: 88,
    aiPriorityRationale: 'Staircase structural integrity compromised after seismic shaking. Safe evacuation ladder required.',
    status: 'RESCUE ASSIGNED',
    reporterName: 'Meenakshi Iyer',
    phone: '+91 98205 33412',
    specialNeeds: '1 pregnant mother and 2 toddlers',
    assignedTeamId: 'team-mfb-1',
    assignedTeamName: 'Mumbai Fire Brigade & Rescue Squad',
    assignedAt: '8 mins ago',
    timestamp: '22 mins ago',
    verifiedByOfficer: true
  },
  // Maharashtra Fire SOS Requests
  {
    id: 'SOS-MH-FIRE-101',
    emergencyType: 'Fire',
    peopleAffected: 8,
    assistanceRequired: 'Rescue',
    description: 'Dense black toxic chemical smoke trapped workers on terrace of packaging shed adjacent to burning reactor plant.',
    location: {
      lat: 19.0715,
      lng: 73.1110,
      address: 'Plot 44, MIDC Industrial Area, Taloja, Navi Mumbai, Maharashtra',
      district: 'Raigad'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 99,
    aiPriorityRationale: 'Hazardous chemical vapor inhalation hazard + cut off on roof terrace. Emergency snorkel basket needed.',
    status: 'IN PROGRESS',
    reporterName: 'Rameshwar Gupta',
    phone: '+91 97022 41908',
    specialNeeds: 'Severe smoke inhalation, oxygen cylinders and burn first aid kits needed',
    assignedTeamId: 'team-mfb-1',
    assignedTeamName: 'Mumbai Fire Brigade & Hazmat Unit',
    assignedAt: '10 mins ago',
    timestamp: '20 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-MH-FIRE-102',
    emergencyType: 'Fire',
    peopleAffected: 3,
    assistanceRequired: 'Medical',
    description: 'Forest fire smoke blown across expressway rest stop. Asthmatic elder suffering severe breathing distress.',
    location: {
      lat: 18.7510,
      lng: 73.3710,
      address: 'Expressway Food Mall, Khandala, Western Ghats, Maharashtra',
      district: 'Pune'
    },
    priority: 'HIGH',
    aiPriorityScore: 86,
    aiPriorityRationale: 'Acute respiratory distress in dense brushfire smoke corridor.',
    status: 'UNDER REVIEW',
    reporterName: 'Priya Deshmukh',
    phone: '+91 98810 67321',
    specialNeeds: 'Nebulizer / Medical oxygen ambulance',
    timestamp: '27 mins ago',
    verifiedByOfficer: false
  },
  // Maharashtra Other Hazards SOS (Landslides / Storms)
  {
    id: 'SOS-MH-OTHER-101',
    emergencyType: 'Other',
    peopleAffected: 7,
    assistanceRequired: 'Rescue',
    description: 'Heavy mudslide blocked approach road and crushed outhouse. 7 villagers stranded with no power or clean water.',
    location: {
      lat: 18.9110,
      lng: 73.2310,
      address: 'Irshalgad Wasti, Khalapur, Raigad, Maharashtra',
      district: 'Raigad'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 95,
    aiPriorityRationale: 'Remote hilltop tribal village isolated by active mudflow. Air or rough-terrain rope rescue required.',
    status: 'RESCUE ASSIGNED',
    reporterName: 'Eknath Pagi',
    phone: '+91 94211 99012',
    specialNeeds: 'Infant needing formula and dry food rations',
    assignedTeamId: 'team-ndrf-1',
    assignedTeamName: 'NDRF 5th Battalion (Maharashtra Rescue Wing)',
    assignedAt: '15 mins ago',
    timestamp: '40 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-2026-8941',
    emergencyType: 'Flood',
    peopleAffected: 5,
    assistanceRequired: 'Rescue',
    description: 'Water has risen above ground floor windows. Two elderly family members trapped on 2nd floor balcony.',
    location: {
      lat: 34.0695,
      lng: -118.2345,
      address: '424 Delta River Way, Apt 3',
      district: 'North Delta'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 96,
    aiPriorityRationale: 'Rapid water level rise (+2.8m stage) + 2 vulnerable elderly trapped above floodline.',
    status: 'IN PROGRESS',
    reporterName: 'Tariq Mansoor',
    phone: '+1 (555) 392-1088',
    specialNeeds: 'Elderly with limited mobility, requires stretcher hoist',
    assignedTeamId: 'team-boat-1',
    assignedTeamName: 'Delta Swiftwater Rescue Unit 1',
    assignedAt: '12 mins ago',
    timestamp: '28 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-2026-8942',
    emergencyType: 'Trapped',
    peopleAffected: 3,
    assistanceRequired: 'Rescue',
    description: 'Sedan stalled in rising underpass water. Doors jammed by hydrostatic pressure. Water up to dashboard.',
    location: {
      lat: 34.0620,
      lng: -118.2310,
      address: 'Railroad Underpass & North 1st St',
      district: 'North Delta'
    },
    priority: 'CRITICAL',
    aiPriorityScore: 93,
    aiPriorityRationale: 'Vehicle submerged in culvert vortex. Rapid submersion risk within 15 minutes.',
    status: 'RESCUE ASSIGNED',
    reporterName: 'Elena Rostova',
    phone: '+1 (555) 847-2291',
    specialNeeds: '1 child on board',
    assignedTeamId: 'team-usar-2',
    assignedTeamName: 'Urban Search & Extrication 2',
    assignedAt: '5 mins ago',
    timestamp: '18 mins ago',
    verifiedByOfficer: true
  },
  {
    id: 'SOS-2026-8943',
    emergencyType: 'Medical',
    peopleAffected: 1,
    assistanceRequired: 'Medical',
    description: 'Severe asthma crisis exacerbated by storm debris. Oxygen concentrator battery at 12%, power cut.',
    location: {
      lat: 34.0410,
      lng: -118.2520,
      address: '812 Willow St, 3rd Floor',
      district: 'Central Lowlands'
    },
    priority: 'HIGH',
    aiPriorityScore: 84,
    aiPriorityRationale: 'Life-critical medical equipment battery depletion within 30 minutes in isolated blackout sector.',
    status: 'UNDER REVIEW',
    reporterName: 'Carlos Mendez',
    phone: '+1 (555) 604-9811',
    specialNeeds: 'Requires portable supplemental oxygen and medical transport',
    timestamp: '34 mins ago',
    verifiedByOfficer: false
  },
  {
    id: 'SOS-2026-8944',
    emergencyType: 'Landslide',
    peopleAffected: 4,
    assistanceRequired: 'Evacuation',
    description: 'Mudslide cracked retaining wall behind duplex. Driveway washed out, unable to drive down mountain road.',
    location: {
      lat: 34.0815,
      lng: -118.2045,
      address: '1410 Skyline Vista Lane',
      district: 'East Escarpment'
    },
    priority: 'HIGH',
    aiPriorityScore: 81,
    aiPriorityRationale: 'Structural foundation compromised by slope displacement. Evacuation route blocked.',
    status: 'REQUEST RECEIVED',
    reporterName: 'Sarah Jenkins',
    phone: '+1 (555) 431-7704',
    specialNeeds: 'Two family pets needing carrier transport',
    timestamp: '41 mins ago',
    verifiedByOfficer: false
  },
  {
    id: 'SOS-2026-8945',
    emergencyType: 'Accident',
    peopleAffected: 2,
    assistanceRequired: 'Transport',
    description: 'Downed tree crushed hood of vehicle during evacuation. Both passengers uninjured but stranded in rain.',
    location: {
      lat: 34.0320,
      lng: -118.2610,
      address: 'Grand Ave at 12th St',
      district: 'Central Lowlands'
    },
    priority: 'MODERATE',
    aiPriorityScore: 62,
    aiPriorityRationale: 'No active trauma reported, safe shelter in vehicle, road crew needed for clearance.',
    status: 'REQUEST RECEIVED',
    reporterName: 'Kevin Patel',
    phone: '+1 (555) 219-5503',
    timestamp: '50 mins ago',
    verifiedByOfficer: false
  }
];

export const INITIAL_RESCUE_TEAMS: RescueTeam[] = [
  // Maharashtra Rescue Squads
  {
    id: 'team-ndrf-1',
    name: 'NDRF 5th Battalion (Maharashtra Rescue Wing)',
    unitCode: 'NDRF-MH-05',
    type: 'Swiftwater Rescue / Boat',
    personnelCount: 12,
    equipment: ['4x Motorized Inflatable Rescue Boats', 'Deepwater Lifejackets', 'Satellite Comm Radios'],
    status: 'ON SCENE',
    currentLocation: {
      lat: 19.0740,
      lng: 72.8760,
      address: 'Kurla West Rescue Staging Post, Mumbai, Maharashtra',
      district: 'Mumbai'
    },
    currentAssignmentId: 'SOS-2026-8941',
    contactFreq: 'VHF 155.475 MHz (Disaster Band)',
    leaderName: 'Cmdr. R. Deshmukh'
  },
  {
    id: 'team-sdrf-1',
    name: 'Maharashtra SDRF Ghats Search Unit',
    unitCode: 'SDRF-RTG-02',
    type: 'Urban Search & Rescue',
    personnelCount: 8,
    equipment: ['Rope Extraction Kits', 'Hydraulic Cutters', 'High-Clearance 4x4 Vehicles'],
    status: 'EN ROUTE',
    currentLocation: {
      lat: 17.5310,
      lng: 73.5190,
      address: 'NH-66 Highway Depot, Chiplun, Maharashtra',
      district: 'Ratnagiri'
    },
    contactFreq: 'VHF 154.280 MHz',
    leaderName: 'Insp. A. Patil'
  },
  {
    id: 'team-mfb-1',
    name: 'Mumbai Fire Brigade & Water Extraction Squad',
    unitCode: 'MFB-BKC-01',
    type: 'Fire & Hazmat',
    personnelCount: 10,
    equipment: ['Heavy De-watering Pumps', 'Thermal Cameras', 'Emergency Flood Ladders'],
    status: 'AVAILABLE',
    currentLocation: {
      lat: 19.0620,
      lng: 72.8690,
      address: 'Bandra Fire Station, BKC, Mumbai, Maharashtra',
      district: 'Mumbai'
    },
    contactFreq: 'VHF 153.830 MHz',
    leaderName: 'Station Officer S. Shinde'
  },
  // Metro Reference Teams
  {
    id: 'team-boat-1',
    name: 'Delta Swiftwater Rescue Unit 1',
    unitCode: 'SRU-01',
    type: 'Swiftwater Rescue / Boat',
    personnelCount: 6,
    equipment: ['2x Inflatable Zodiac Boats (40HP)', 'Drysuits & Float Lines', 'Night FLIR Imagers'],
    status: 'ON SCENE',
    currentLocation: {
      lat: 34.0685,
      lng: -118.2335,
      address: 'North Delta River Pier 2',
      district: 'North Delta'
    },
    currentAssignmentId: 'SOS-2026-8941',
    contactFreq: 'VHF 155.475 MHz',
    leaderName: 'Capt. Marcus Vance'
  },
  {
    id: 'team-usar-2',
    name: 'Urban Search & Extrication 2',
    unitCode: 'USAR-02',
    type: 'Urban Search & Rescue',
    personnelCount: 8,
    equipment: ['Hydraulic Jaws of Life', 'Acoustic Listening Devices', 'Heavy Winch Truck'],
    status: 'EN ROUTE',
    currentLocation: {
      lat: 34.0580,
      lng: -118.2380,
      address: 'En route via Main St Bypass',
      district: 'North Delta'
    },
    currentAssignmentId: 'SOS-2026-8942',
    contactFreq: 'VHF 154.280 MHz',
    leaderName: 'Lt. Nadia Chen'
  },
  {
    id: 'team-medevac-1',
    name: 'Tactical Paramedic Medevac 1',
    unitCode: 'TPM-01',
    type: 'Medical Evac',
    personnelCount: 4,
    equipment: ['High-clearance 4x4 Ambulance', 'Mobile Ventilators & O2', 'Trauma Triage Pod'],
    status: 'AVAILABLE',
    currentLocation: {
      lat: 34.0510,
      lng: -118.2450,
      address: 'Metro Trauma Staging Area 1',
      district: 'Downtown Core'
    },
    contactFreq: 'VHF 155.340 MHz',
    leaderName: 'Dr. Aris Thorne'
  },
  {
    id: 'team-drone-1',
    name: 'Aerial Drone Situational Recon',
    unitCode: 'UAV-01',
    type: 'Aerial Drone Recon',
    personnelCount: 3,
    equipment: ['3x Matrice 350 Thermal Drones', 'LiDAR Terrain Scanner', 'Satellite Uplink Van'],
    status: 'ON SCENE',
    currentLocation: {
      lat: 34.0840,
      lng: -118.2030,
      address: 'East Ridge Overlook Observation Post',
      district: 'East Escarpment'
    },
    contactFreq: 'Telemetry Band 5.8 GHz',
    leaderName: 'Chief Tech Samira Roy'
  },
  {
    id: 'team-hazmat-1',
    name: 'Specialized Hazmat & Containment',
    unitCode: 'HM-01',
    type: 'Fire & Hazmat',
    personnelCount: 6,
    equipment: ['Level A Hazmat Ensembles', 'Chemical Neutralizer Pumps', 'Water Boom Barriers'],
    status: 'ASSIGNED',
    currentLocation: {
      lat: 34.0170,
      lng: -118.2170,
      address: 'South Basin Perimeter',
      district: 'South Industrial'
    },
    contactFreq: 'VHF 153.830 MHz',
    leaderName: 'Capt. David Ross'
  }
];

export const INITIAL_FACILITIES: Facility[] = [
  // Maharashtra Facilities
  {
    id: 'fac-kem-hosp',
    name: 'KEM Hospital & Emergency Trauma Center',
    type: 'Hospital',
    location: {
      lat: 19.0020,
      lng: 72.8430,
      address: 'Acharya Donde Marg, Parel, Mumbai, Maharashtra 400012',
      district: 'Mumbai'
    },
    capacity: 1800,
    currentOccupancy: 1650,
    availableBeds: 150,
    icuBedsAvailable: 26,
    resources: ['24/7 Level 1 Trauma Care', 'Blood Bank', 'Dedicated Disaster Ward', 'Backup Generators'],
    contactPhone: '+91 22 2410 7000',
    status: 'Operational'
  },
  {
    id: 'fac-bkc-shelter',
    name: 'BKC MMRDA Grounds Mega Relief Camp',
    type: 'Shelter',
    location: {
      lat: 19.0600,
      lng: 72.8680,
      address: 'MMRDA Exhibition Grounds, BKC, Mumbai, Maharashtra 400051',
      district: 'Mumbai'
    },
    capacity: 6000,
    currentOccupancy: 1400,
    availableBeds: 4600,
    foodDaysRemaining: 15,
    resources: ['Dry Sleeping Halls', 'Doctor Checkup Staging', 'Community Kitchen (Langar)', 'Clean Drinking Water'],
    contactPhone: '+91 22 2659 0000',
    status: 'Operational'
  },
  {
    id: 'fac-sassoon-pune',
    name: 'Sassoon General Hospital & Relief Hub',
    type: 'Hospital',
    location: {
      lat: 18.5260,
      lng: 73.8740,
      address: 'Near Pune Railway Station, Pune, Maharashtra 411001',
      district: 'Pune'
    },
    capacity: 1200,
    currentOccupancy: 1080,
    availableBeds: 120,
    icuBedsAvailable: 18,
    resources: ['Emergency Ambulances', 'Trauma Unit', 'Oxygen Supplies'],
    contactPhone: '+91 20 2612 8000',
    status: 'Operational'
  },
  {
    id: 'fac-cpr-kolhapur',
    name: 'CPR Civil Hospital & Flood Relief Center',
    type: 'Hospital',
    location: {
      lat: 16.6950,
      lng: 74.2250,
      address: 'Bhausinghji Road, Kolhapur, Maharashtra 416002',
      district: 'Kolhapur'
    },
    capacity: 850,
    currentOccupancy: 710,
    availableBeds: 140,
    icuBedsAvailable: 15,
    resources: ['24/7 Trauma Care', 'Anti-Venom & Water-Borne Disease Ward', 'Disaster Relief Ward'],
    contactPhone: '+91 231 264 1125',
    status: 'Operational'
  },
  {
    id: 'fac-nashik-civil',
    name: 'Nashik District Civil Hospital',
    type: 'Hospital',
    location: {
      lat: 19.9920,
      lng: 73.7840,
      address: 'Trimbak Road, Nashik, Maharashtra 422002',
      district: 'Nashik'
    },
    capacity: 700,
    currentOccupancy: 590,
    availableBeds: 110,
    icuBedsAvailable: 12,
    resources: ['Emergency Medical Wards', 'High Water Rescue Ambulance', 'Clean Water Purification'],
    contactPhone: '+91 253 257 2361',
    status: 'Operational'
  },
  {
    id: 'fac-pune-balewadi',
    name: 'Balewadi Sports Complex Emergency Relief Camp',
    type: 'Shelter',
    location: {
      lat: 18.5730,
      lng: 73.7680,
      address: 'Balewadi Stadium, Pune, Maharashtra 411045',
      district: 'Pune'
    },
    capacity: 4500,
    currentOccupancy: 820,
    availableBeds: 3680,
    foodDaysRemaining: 12,
    resources: ['Spacious Indoor Arena', 'Hot Food Supply', 'Medical First Aid Desks', 'Family Sanitation'],
    contactPhone: '+91 20 2739 4000',
    status: 'Operational'
  },
  // Metro Reference Facilities
  {
    id: 'fac-hosp-1',
    name: 'Metro University Trauma & Emergency Center',
    type: 'Hospital',
    location: {
      lat: 34.0560,
      lng: -118.2520,
      address: '1200 Healthcare Plaza',
      district: 'Downtown Core'
    },
    capacity: 450,
    currentOccupancy: 380,
    availableBeds: 70,
    icuBedsAvailable: 12,
    resources: ['24/7 Level 1 Trauma', 'Helipad Operational', 'Backup Diesel Generators', 'Hyperbaric Oxygen'],
    contactPhone: '+1 (555) 911-4000',
    status: 'Operational'
  },
  {
    id: 'fac-hosp-2',
    name: 'Riverside Community Hospital',
    type: 'Hospital',
    location: {
      lat: 34.0720,
      lng: -118.2250,
      address: '89 River Boulevard',
      district: 'North Delta'
    },
    capacity: 220,
    currentOccupancy: 205,
    availableBeds: 15,
    icuBedsAvailable: 2,
    resources: ['Emergency Room Active', 'Flood Wall Intact', 'Ambulance Dock Open'],
    contactPhone: '+1 (555) 911-3200',
    status: 'Near Capacity'
  },
  {
    id: 'fac-shelt-1',
    name: 'Civic Arena Central Evacuation Shelter',
    type: 'Shelter',
    location: {
      lat: 34.0430,
      lng: -118.2670,
      address: '1111 S Figueroa Boulevard',
      district: 'West Basin'
    },
    capacity: 1500,
    currentOccupancy: 740,
    availableBeds: 760,
    foodDaysRemaining: 14,
    resources: ['Red Cross Medical Station', 'Pet Holding Zone', 'Clean Potable Water (10k Gal)', 'Starlink Wifi'],
    contactPhone: '+1 (555) 321-8800',
    status: 'Operational'
  },
  {
    id: 'fac-shelt-2',
    name: 'North Valley High School Emergency Camp',
    type: 'Shelter',
    location: {
      lat: 34.0780,
      lng: -118.2410,
      address: '450 North Valley Way',
      district: 'North Delta'
    },
    capacity: 600,
    currentOccupancy: 530,
    availableBeds: 70,
    foodDaysRemaining: 6,
    resources: ['Gymnasium Cots', 'Infant Care Nursery', 'Hot Meal Distribution', 'Hygiene Kits'],
    contactPhone: '+1 (555) 321-8910',
    status: 'Near Capacity'
  }
];

export const INITIAL_ALERTS: DisasterAlert[] = [
  // Maharashtra Disaster Alerts
  {
    id: 'alt-mh-01',
    title: 'RED ALERT: Extreme Rainfall & Mithi River Spillage (Mumbai, Maharashtra)',
    hazardType: 'Flash Flood',
    severity: 'CRITICAL',
    region: 'Mumbai & MMR Region, Maharashtra',
    coordinates: { lat: 19.0728, lng: 72.8797 },
    radiusKm: 4.5,
    issuedAt: '20 mins ago',
    expiresAt: 'In 8 hours',
    headline: 'IMD Red Alert Active for Mumbai, Thane, and Raigad Districts, Maharashtra.',
    instructions: [
      'Avoid low-lying areas near Mithi River, Kurla, Hindmata, and Milan Subway.',
      'Stay inside dry, safe buildings. Do not drive through flooded underpasses.',
      'Head to BKC MMRDA Ground Emergency Shelter if in low-lying ground floor areas.',
      'Keep phones charged and call 1916 (BMC Disaster Helpline) or 112 for immediate rescue.'
    ],
    source: 'Maharashtra State Disaster Management Authority & IMD'
  },
  {
    id: 'alt-mh-02',
    title: 'ORANGE ALERT: Konkan Coast & Western Ghats Landslide Warning (Maharashtra)',
    hazardType: 'Landslide',
    severity: 'HIGH',
    region: 'Chiplun & Raigad Ghats, Maharashtra',
    coordinates: { lat: 17.5323, lng: 73.5186 },
    radiusKm: 5.0,
    issuedAt: '45 mins ago',
    expiresAt: 'In 12 hours',
    headline: 'Heavy monsoon downpour causing soil slippage along Mumbai-Goa Highway (NH-66).',
    instructions: [
      'Residents along steep hillsides in Chiplun must relocate to municipal shelters.',
      'Old Vashishti river bridge is temporarily restricted to emergency vehicles only.',
      'Follow local district disaster control room alerts.'
    ],
    source: 'Ratnagiri District Disaster Control Room'
  },
  // Maharashtra Earthquake Alert
  {
    id: 'alt-mh-eq-01',
    title: 'ORANGE ALERT: M5.4 Earthquake Tremor & Aftershock Advisory (Maharashtra)',
    hazardType: 'Earthquake',
    severity: 'HIGH',
    region: 'Koyna-Satara & South Maharashtra Basin',
    coordinates: { lat: 17.3980, lng: 73.7480 },
    radiusKm: 6.0,
    issuedAt: '15 mins ago',
    expiresAt: 'In 12 hours',
    headline: 'National Seismological Centre recorded M5.4 tremor with epicenter near Koynanagar.',
    instructions: [
      'DROP, COVER, AND HOLD ON under sturdy desks or door frames. Stay away from glass windows.',
      'Turn off residential LPG gas cylinder regulators and main electric switch immediately.',
      'Do NOT enter visibly cracked or old stone buildings until certified by engineers.',
      'Assemble in open playgrounds or wide fields away from overhead wires and power poles.'
    ],
    source: 'National Centre for Seismology & Maharashtra Relief Dept'
  },
  // Maharashtra Fire Alert
  {
    id: 'alt-mh-fire-01',
    title: 'RED ALERT: Major Chemical Factory Fire & Toxic Smoke Hazard (Navi Mumbai, Maharashtra)',
    hazardType: 'Building Fire',
    severity: 'CRITICAL',
    region: 'Taloja MIDC Industrial & Residential Corridor, Maharashtra',
    coordinates: { lat: 19.0700, lng: 73.1100 },
    radiusKm: 4.5,
    issuedAt: '25 mins ago',
    expiresAt: 'In 6 hours',
    headline: 'Industrial solvent reactor explosion causing heavy smoke plume drifting southwest.',
    instructions: [
      'Wear N95 masks or press damp cotton cloth over nose and mouth to prevent smoke inhalation.',
      'Keep all doors and windows tightly closed with damp towels placed beneath door gaps.',
      'Evacuate immediately if located within 1 km downwind of MIDC Phase II.',
      'Dial 101 for Fire Brigade or 112 for Police/Medical evacuation assistance.'
    ],
    source: 'Maharashtra Fire Services & Raigad District Administration'
  },
  // Maharashtra Other Hazards Alert
  {
    id: 'alt-mh-other-01',
    title: 'ORANGE ALERT: Saturated Soil & Hillside Landslide Warning (Raigad, Maharashtra)',
    hazardType: 'Landslide',
    severity: 'HIGH',
    region: 'Khalapur & Irshalwadi Slopes, Raigad, Maharashtra',
    coordinates: { lat: 18.9100, lng: 73.2300 },
    radiusKm: 4.0,
    issuedAt: '35 mins ago',
    expiresAt: 'In 10 hours',
    headline: 'Geological Survey of India reports high risk of slope failure along hillside settlements.',
    instructions: [
      'Listen for sudden rumbling noises, cracking trees, or sudden muddy water from hillsides.',
      'Relocate to designated municipal schools and tehsildar relief camps.',
      'Keep an emergency go-bag ready with essential medicines, torch, and identification documents.'
    ],
    source: 'Geological Survey of India & Raigad Disaster Cell'
  },
  // Metro Reference Alerts
  {
    id: 'alt-01',
    title: 'RED ALERT: Extreme River Flood Stage & Levee Breach Warning',
    hazardType: 'Flash Flood',
    severity: 'CRITICAL',
    region: 'North Delta River Basin (Zone A)',
    coordinates: { lat: 34.0680, lng: -118.2320 },
    radiusKm: 3.5,
    issuedAt: '40 mins ago',
    expiresAt: 'In 6 hours',
    headline: 'Mandatory Evacuation Order Issued for North Delta River Corridor.',
    instructions: [
      'Immediately move to higher ground outside the red inundation boundary.',
      'Do not attempt to drive or walk through floodwaters. Turn Around, Don\'t Drown.',
      'Head west toward Civic Arena Central Evacuation Shelter on Figueroa Blvd.',
      'Keep phones charged and tune to civil defense broadcast on 91.5 FM.'
    ],
    source: 'National Hydrological Center & Emergency Operations Center'
  },
  {
    id: 'alt-02',
    title: 'ORANGE ALERT: Ridge Escarpment Landslide & Debris Flow Risk',
    hazardType: 'Landslide',
    severity: 'HIGH',
    region: 'Eastern Hillside Escarpment (Zone B)',
    coordinates: { lat: 34.0850, lng: -118.2010 },
    radiusKm: 2.8,
    issuedAt: '1 hr ago',
    expiresAt: 'In 12 hours',
    headline: 'Steep Slopes Saturated at 94%. Rockfall Hazards Active along Route 9.',
    instructions: [
      'Residents along Skyline Vista and Canyon Pass must evacuate immediately.',
      'Ridge Highway is closed at Mile Marker 8 due to mud deposits.',
      'Use Valley Boulevard alternate western bypass only.'
    ],
    source: 'Geological Survey Division'
  },
  {
    id: 'alt-03',
    title: 'YELLOW ALERT: Urban Lowland Storm Drainage Capacity Surcharge',
    hazardType: 'Flood',
    severity: 'MODERATE',
    region: 'Central Lowlands Urban Drainage (Zone C)',
    coordinates: { lat: 34.0380, lng: -118.2580 },
    radiusKm: 4.0,
    issuedAt: '2 hrs ago',
    expiresAt: 'In 8 hours',
    headline: 'Street ponding up to 0.7m. Avoid freeway underpasses and subterranean garages.',
    instructions: [
      'Move high-value assets and electronics above ground level.',
      'Avoid parking in basement parking garages.',
      'Report blocked storm drains to ResqAi hotline.'
    ],
    source: 'Municipal Water & Power Authority'
  }
];

export const INITIAL_EARLY_WARNINGS: EarlyWarning[] = [
  // Maharashtra Early Warning
  {
    id: 'ew-mh-01',
    predictedDisaster: 'Mithi River Surge & High Tide Confluence (Maharashtra)',
    riskLevel: 'CRITICAL',
    region: 'Mumbai Coastal Basin, Maharashtra',
    coordinates: { lat: 19.0728, lng: 72.8797 },
    predictionBasis: 'Automated telemetry from IMD Santa Cruz Doppler radar (128mm/hr) combined with Arabian Sea 4.6-meter high tide lock.',
    confidenceScore: 94,
    sensorMetrics: {
      rainfallMm: 128,
      riverLevelMeters: 4.8,
      crestEstimateHours: 2.0
    },
    forecastWindow: 'Next 1.5 - 3 hours',
    issuedAt: '25 mins ago',
    recommendedActions: [
      'Deploy NDRF rubber motorboats along Kurla West and Kranti Nagar',
      'Open BKC MMRDA shelter halls for residents living along riverbank',
      'Divert suburban road traffic to elevated Eastern Freeway'
    ]
  },
  {
    id: 'ew-01',
    predictedDisaster: 'Crest Overspill & Levee Hydrostatic Overpressure',
    riskLevel: 'CRITICAL',
    region: 'North Delta Mile 12-16',
    coordinates: { lat: 34.0680, lng: -118.2320 },
    predictionBasis: 'Continuous Doppler rainfall rate (48mm/hr) combined with upstream reservoir spillway discharge and historical 100-year inundation model.',
    confidenceScore: 92,
    sensorMetrics: {
      rainfallMm: 48,
      riverLevelMeters: 6.4,
      crestEstimateHours: 1.8
    },
    forecastWindow: 'Next 1.5 - 3 hours',
    issuedAt: '30 mins ago',
    recommendedActions: [
      'Evacuate low-elevation residential zones within 500m of river embankment',
      'Deploy rapid water barriers at Bridge Pier substations',
      'Reroute emergency response traffic through elevated western corridor'
    ]
  },
  {
    id: 'ew-02',
    predictedDisaster: 'Rotational Slope Failure & Mud Inundation',
    riskLevel: 'HIGH',
    region: 'East Ridge Highway Corridor',
    coordinates: { lat: 34.0850, lng: -118.2010 },
    predictionBasis: 'Pore water pressure sensor threshold exceeded (94% saturation). Geophone acoustic telemetry registers micro-tremors indicative of shear failure.',
    confidenceScore: 86,
    sensorMetrics: {
      rainfallMm: 35,
      soilSaturationPct: 94,
      crestEstimateHours: 2.5
    },
    forecastWindow: 'Next 2 - 4 hours',
    issuedAt: '45 mins ago',
    recommendedActions: [
      'Pre-stage heavy bulldozers and excavator units at Ridge Checkpoint Alpha',
      'Issue reverse-911 cell broadcasts to mountain residents',
      'Cut high-voltage overhead grid lines to prevent secondary brush fires'
    ]
  },
  {
    id: 'ew-03',
    predictedDisaster: 'Secondary Flash Flooding in Urban Culverts',
    riskLevel: 'MODERATE',
    region: 'Central Lowlands District',
    coordinates: { lat: 34.0380, lng: -118.2580 },
    predictionBasis: 'Rain cell tracking indicates convective storm band lingering over impervious urban asphalt for additional 90 minutes.',
    confidenceScore: 78,
    sensorMetrics: {
      rainfallMm: 22,
      soilSaturationPct: 80,
      crestEstimateHours: 4.0
    },
    forecastWindow: 'Next 4 - 6 hours',
    issuedAt: '1 hr ago',
    recommendedActions: [
      'Barricade known low-point underpasses on 4th and 8th Streets',
      'Place municipal high-volume suction pumps on standby'
    ]
  }
];

export const INITIAL_VERIFICATIONS: VerificationReport[] = [
  {
    id: 'vr-101',
    claimText: 'Social media post: "The Delta Dam has completely collapsed and a 15-meter tidal wave is heading for Downtown right now!"',
    submittedAt: '35 mins ago',
    status: 'CONTRADICTED',
    confidenceScore: 98,
    factorAnalysis: {
      sourceCredibility: 'Anonymous social media account created 4 days ago with zero prior emergency citations.',
      locationConsistency: 'Claimed location is the Main Reservoir Dam, 22km north.',
      timestampConsistency: 'Telemetry from Dam Control SCADA confirmed 4 mins ago shows spillways operating within normal engineered tolerances.',
      supportingEvidence: 'None found in official hydrological or drone sensors.',
      conflictingReports: 'County Dam Safety Inspector official telemetry report confirms dam structure is 100% sound with 3.2m freeboard remaining.'
    },
    summary: 'False Alarm / Dangerous Misinformation. Dam structure is structurally intact; water is flowing through controlled emergency spillway gates.',
    detailedExplanation: 'A viral video showing floodwaters in another country was falsely tagged with the local dam name. Hydrological sensors and aerial drone UAV-01 visual recon verify that the dam barrier has not collapsed.',
    adviceToCitizens: 'Do NOT panic. Do NOT flee onto gridlocked downtown highways based on this rumor. Follow official ResqAi EOC channels.'
  },
  {
    id: 'vr-102',
    claimText: 'Citizen report: "North Expressway Bridge is impassable with over 3 feet of water rushing over the deck near Mile 14."',
    submittedAt: '50 mins ago',
    status: 'SUPPORTED',
    confidenceScore: 94,
    factorAnalysis: {
      sourceCredibility: 'Corroborated by 3 distinct commuter reports and verified highway traffic camera feed #104.',
      locationConsistency: 'Coordinates match the known low-pier dip at North Expressway and Delta Creek.',
      timestampConsistency: 'Time of report aligns directly with upstream flash flood surge curve.',
      supportingEvidence: 'Emergency Incident #INC-101 is actively open at this exact coordinate with 3 trapped vehicles.',
      conflictingReports: 'No conflicting data.'
    },
    summary: 'Verified Hazard. North Expressway Bridge is fully submerged and closed to all traffic.',
    detailedExplanation: 'Ground units and swiftwater boat teams have confirmed 1.1 meters of water moving at rapid velocity across the bridge deck. Structural integrity evaluation is pending.',
    adviceToCitizens: 'Completely avoid the North Expressway corridor. Use Western Bypass Highway 101.'
  },
  {
    id: 'vr-103',
    claimText: 'WhatsApp message: "Civic Arena shelter has run out of baby formula and drinking water, people are being turned away."',
    submittedAt: '1 hr 10 mins ago',
    status: 'CONTRADICTED',
    confidenceScore: 91,
    factorAnalysis: {
      sourceCredibility: 'Unverified forwarded message chain.',
      locationConsistency: 'Civic Arena Central Evacuation Shelter on Figueroa Blvd.',
      timestampConsistency: 'Shelter inventory log updated 15 minutes ago by Red Cross logistics coordinator.',
      supportingEvidence: 'No supply distress calls received by 211 dispatch.',
      conflictingReports: 'Civic Arena reports 10,000 gallons of potable water and 14 days of palletized emergency rations, with 760 open beds.'
    },
    summary: 'Inaccurate Claim. Civic Arena is fully operational and accepting evacuees with ample supplies.',
    detailedExplanation: 'Supply lines to Civic Arena from the western corridor remain completely open and uncompromised. The shelter is actively welcoming families.',
    adviceToCitizens: 'Civic Arena is safe, open, and equipped. If evacuating from Zone A or B, you may proceed there directly.'
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'High Risk Alert in North Delta',
    message: 'Mandatory evacuation order active for River Delta Basin. Flood crest approaching within 2 hours.',
    type: 'alert',
    severity: 'critical',
    timestamp: '15 mins ago',
    read: false,
    actionRoute: 'alerts'
  },
  {
    id: 'notif-2',
    title: 'SOS Update: Rescue Team Dispatched',
    message: 'Swiftwater Rescue Unit 1 has been assigned to request #SOS-2026-8941 on Delta River Way.',
    type: 'sos_update',
    severity: 'high',
    timestamp: '25 mins ago',
    read: false,
    actionRoute: 'sos'
  },
  {
    id: 'notif-3',
    title: 'Early Warning: Hillside Soil Saturation',
    message: 'Geological sensors indicate 94% moisture on East Ridge slopes. Avoid Route 9.',
    type: 'warning',
    severity: 'moderate',
    timestamp: '45 mins ago',
    read: true,
    actionRoute: 'gis'
  },
  {
    id: 'notif-4',
    title: 'Rumor Debunked: Dam Structural Integrity',
    message: 'ResqAi verification engine confirms Delta Dam is structurally safe and operating normally.',
    type: 'system',
    severity: 'low',
    timestamp: '1 hr ago',
    read: true,
    actionRoute: 'verify'
  }
];

// Preset locations for the interactive Geolocation Risk Evaluator
export const PRESET_TEST_LOCATIONS = [
  // 🇮🇳 Maharashtra Locations
  {
    name: 'Mumbai — Kurla / Mithi River (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.0728,
    lng: 72.8797,
    address: 'LBS Marg & Mithi River Basin, Kurla West, Mumbai, Maharashtra 400070',
    simulatedRisk: 'CRITICAL' as const,
    riskZoneName: 'Mumbai Mithi River Basin (Maharashtra)'
  },
  {
    name: 'Chiplun — Vashishti River Valley (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 17.5323,
    lng: 73.5186,
    address: 'Old Bazaar & Vashishti Ghats, Chiplun, Ratnagiri, Maharashtra 415605',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Western Ghats / Chiplun Valley (Maharashtra)'
  },
  {
    name: 'Pune — Sinhagad Road / Mutha River (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 18.4967,
    lng: 73.8322,
    address: 'Sinhagad Road near Rajaram Bridge, Pune, Maharashtra 411030',
    simulatedRisk: 'MODERATE' as const,
    riskZoneName: 'Pune Mutha River Drainage (Maharashtra)'
  },
  {
    name: 'Kolhapur — Panchganga River Basin (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 16.7050,
    lng: 74.2433,
    address: 'Panchganga River Floodplain, Kolhapur, Maharashtra 416012',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Kolhapur Panchganga Basin (Maharashtra)'
  },
  {
    name: 'Nashik — Godavari River & Ramkund (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.9975,
    lng: 73.7898,
    address: 'Ramkund Ghats, Panchavati, Nashik, Maharashtra 422003',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Nashik Godavari River & Ramkund (Maharashtra)'
  },
  {
    name: 'Raigad — Mahad / Savitri River Basin (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 18.0827,
    lng: 73.4217,
    address: 'Old Bazaar & Savitri Riverfront, Mahad, Raigad, Maharashtra 402301',
    simulatedRisk: 'CRITICAL' as const,
    riskZoneName: 'Raigad Mahad Savitri River Basin (Maharashtra)'
  },
  {
    name: 'Nagpur — Ambazari Lake Area (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 21.1307,
    lng: 79.0435,
    address: 'Ambazari Lake Overflow & Shankar Nagar, Nagpur, Maharashtra 440010',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Nagpur Ambazari Lake & Nag River (Maharashtra)'
  },
  {
    name: 'Thane — Ghodbunder & Creek Belt (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.2183,
    lng: 72.9781,
    address: 'Ghodbunder Road & Thane Creek Corridor, Thane, Maharashtra 400607',
    simulatedRisk: 'MODERATE' as const,
    riskZoneName: 'Thane Ghodbunder & Creek Coastal Belt (Maharashtra)'
  },
  {
    name: 'Mumbai — BKC MMRDA Ground Shelter (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.0600,
    lng: 72.8680,
    address: 'MMRDA Relief Grounds, BKC, Bandra East, Mumbai, Maharashtra 400051',
    simulatedRisk: 'LOW' as const,
    riskZoneName: 'Safe Evacuation Center'
  },
  {
    name: 'Pune — Balewadi Sports Complex Shelter (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 18.5730,
    lng: 73.7680,
    address: 'Balewadi Stadium Emergency Relief Camp, Pune, Maharashtra 411045',
    simulatedRisk: 'LOW' as const,
    riskZoneName: 'Safe Evacuation Center'
  },
  // Maharashtra Disaster Test Locations (Earthquake, Fire, Landslide)
  {
    name: 'Koynanagar — Earthquake Tremor Epicenter (Satara, Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 17.3980,
    lng: 73.7480,
    address: 'Koyna Dam Colony & Bazaar, Koynanagar, Satara, Maharashtra 415207',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Koyna-Warna Fault Seismic Zone (Satara, Maharashtra)'
  },
  {
    name: 'Taloja MIDC — Chemical Factory Fire (Navi Mumbai, Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.0700,
    lng: 73.1100,
    address: 'MIDC Phase II Industrial Area, Taloja, Navi Mumbai, Maharashtra 410208',
    simulatedRisk: 'CRITICAL' as const,
    riskZoneName: 'Taloja MIDC Industrial Chemical Fire Zone (Navi Mumbai, Maharashtra)'
  },
  {
    name: 'Mumbai — BKC High-Rise Tower Fire (Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.0650,
    lng: 72.8680,
    address: 'G Block, Bandra Kurla Complex, Mumbai, Maharashtra 400051',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Bandra-Kurla Complex (BKC) Commercial High-Rise Fire (Mumbai, Maharashtra)'
  },
  {
    name: 'Khalapur — Irshalwadi Landslide Danger (Raigad, Maharashtra)',
    region: 'Maharashtra',
    state: 'Maharashtra',
    country: 'India',
    lat: 18.9100,
    lng: 73.2300,
    address: 'Irshalgad Base, Khalapur, Raigad, Maharashtra 410206',
    simulatedRisk: 'CRITICAL' as const,
    riskZoneName: 'Irshalwadi / Khalapur Landslide Danger Zone (Raigad, Maharashtra)'
  },
  // Reference Test Locations
  {
    name: 'North Delta River (High Risk Area)',
    region: 'Metro Valley',
    state: 'California',
    country: 'USA',
    lat: 34.0685,
    lng: -118.2330,
    address: 'Delta River Way & Marina Ave (Zone A)',
    simulatedRisk: 'CRITICAL' as const,
    riskZoneName: 'North Delta River Basin (Zone A)'
  },
  {
    name: 'East Ridge Escarpment (Landslide Zone)',
    region: 'Metro Valley',
    state: 'California',
    country: 'USA',
    lat: 34.0845,
    lng: -118.2015,
    address: '1420 Skyline Vista (Zone B)',
    simulatedRisk: 'HIGH' as const,
    riskZoneName: 'Eastern Hillside Escarpment (Zone B)'
  },
  {
    name: 'Central Lowlands (Drainage Warning)',
    region: 'Metro Valley',
    state: 'California',
    country: 'USA',
    lat: 34.0390,
    lng: -118.2570,
    address: '4th & Maple St, Lowland Sector (Zone C)',
    simulatedRisk: 'MODERATE' as const,
    riskZoneName: 'Central Lowlands Urban Drainage (Zone C)'
  },
  {
    name: 'West Civic Arena (Safe Evacuation Zone)',
    region: 'Metro Valley',
    state: 'California',
    country: 'USA',
    lat: 34.0435,
    lng: -118.2675,
    address: '1111 S Figueroa Blvd (Shelter Area)',
    simulatedRisk: 'LOW' as const,
    riskZoneName: 'Safe Evacuation Zone'
  }
];
