import type { GoogleGenAI } from '@google/genai';
import type { EarlyWarning, RiskLevel } from './src/types/crisis.ts';
import { generateRiskExplanationAI } from './serverAI.ts';

interface MonitoredZone {
  id: string;
  region: string;
  lat: number;
  lng: number;
  riverDischargeHigh: number;
  riverDischargeCritical: number;
}

const MONITORED_ZONES: MonitoredZone[] = [
  {
    id: 'EW-MH-MUMBAI',
    region: 'Mumbai MMR (Mithi Basin)',
    lat: 19.076,
    lng: 72.8777,
    riverDischargeHigh: 180,
    riverDischargeCritical: 420,
  },
  {
    id: 'EW-MH-PUNE',
    region: 'Pune (Mula-Mutha Basin)',
    lat: 18.5204,
    lng: 73.8567,
    riverDischargeHigh: 250,
    riverDischargeCritical: 600,
  },
  {
    id: 'EW-MH-CHIPLUN',
    region: 'Chiplun (Vashishti River)',
    lat: 17.5323,
    lng: 73.5186,
    riverDischargeHigh: 200,
    riverDischargeCritical: 500,
  },
  {
    id: 'EW-MH-KOLHAPUR',
    region: 'Kolhapur (Panchganga Basin)',
    lat: 16.705,
    lng: 74.2433,
    riverDischargeHigh: 220,
    riverDischargeCritical: 550,
  },
  {
    id: 'EW-MH-NASHIK',
    region: 'Nashik (Godavari Basin)',
    lat: 19.9975,
    lng: 73.7898,
    riverDischargeHigh: 240,
    riverDischargeCritical: 580,
  },
  {
    id: 'EW-MH-RAIGAD',
    region: 'Mahad, Raigad (Savitri Basin)',
    lat: 18.0827,
    lng: 73.4217,
    riverDischargeHigh: 190,
    riverDischargeCritical: 450,
  },
];

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function evaluateThresholds(
  zone: MonitoredZone,
  metrics: {
    rainfallMm: number;
    rainfall24hMm: number;
    riverDischargeM3s: number;
    windSpeedKmh: number;
    soilSaturationPct: number;
  },
): {
  riskLevel: RiskLevel;
  hazard: string;
  confidence: number;
  rule: string;
  forecastWindow: string;
} {
  const triggers: string[] = [];
  let level: RiskLevel = 'LOW';
  let hazard = 'Normal Weather & River Monitoring';
  let confidence = 86;

  const maxRisk = (a: RiskLevel, b: RiskLevel): RiskLevel => {
    const rank: Record<RiskLevel, number> = { LOW: 1, MODERATE: 2, HIGH: 3, CRITICAL: 4 };
    return rank[b] > rank[a] ? b : a;
  };

  if (metrics.rainfallMm >= 30 || metrics.rainfall24hMm >= 100) {
    level = maxRisk(level, 'CRITICAL');
    hazard = 'Extreme Rainfall & Flash Flood Risk';
    confidence = 93;
    triggers.push(`Heavy rain (${metrics.rainfallMm} mm/hr, ${metrics.rainfall24hMm} mm/24h)`);
  } else if (metrics.rainfallMm >= 15 || metrics.rainfall24hMm >= 45) {
    level = maxRisk(level, 'HIGH');
    hazard = 'Heavy Rainfall & Urban Waterlogging';
    confidence = 89;
    triggers.push(`Elevated rain (${metrics.rainfallMm} mm/hr, ${metrics.rainfall24hMm} mm/24h)`);
  } else if (metrics.rainfallMm >= 5 || metrics.rainfall24hMm >= 15) {
    level = maxRisk(level, 'MODERATE');
    hazard = 'Moderate Monsoon Rainfall Advisory';
    confidence = 84;
    triggers.push(`Active rainfall (${metrics.rainfall24hMm} mm/24h)`);
  }

  if (metrics.riverDischargeM3s >= zone.riverDischargeCritical) {
    level = maxRisk(level, 'CRITICAL');
    hazard = 'Severe River Flood Warning';
    confidence = Math.max(confidence, 94);
    triggers.push(`River discharge ${metrics.riverDischargeM3s} m³/s ≥ ${zone.riverDischargeCritical} m³/s threshold`);
  } else if (metrics.riverDischargeM3s >= zone.riverDischargeHigh) {
    level = maxRisk(level, 'HIGH');
    if (hazard === 'Normal Weather & River Monitoring') hazard = 'Rising River Level Alert';
    confidence = Math.max(confidence, 88);
    triggers.push(`River discharge ${metrics.riverDischargeM3s} m³/s ≥ ${zone.riverDischargeHigh} m³/s watch`);
  }

  if (metrics.windSpeedKmh >= 70) {
    level = maxRisk(level, 'CRITICAL');
    hazard = 'Severe Storm & High Wind Warning';
    confidence = Math.max(confidence, 91);
    triggers.push(`Dangerous gusts (${metrics.windSpeedKmh} km/h)`);
  } else if (metrics.windSpeedKmh >= 45) {
    level = maxRisk(level, 'MODERATE');
    if (hazard === 'Normal Weather & River Monitoring') hazard = 'Strong Wind Advisory';
    triggers.push(`Strong winds (${metrics.windSpeedKmh} km/h)`);
  }

  return {
    riskLevel: level,
    hazard,
    confidence,
    rule: triggers.length > 0 ? triggers.join('; ') : 'All rainfall, river discharge, and wind readings below alert thresholds',
    forecastWindow: level === 'CRITICAL' ? 'Next 6–12 hours' : 'Next 24 hours',
  };
}

export async function fetchLiveEarlyWarnings(ai: GoogleGenAI | null): Promise<EarlyWarning[]> {
  const issuedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';

  const results = await Promise.all(
    MONITORED_ZONES.map(async (zone): Promise<EarlyWarning> => {
      const lat = zone.lat.toFixed(4);
      const lng = zone.lng.toFixed(4);

      const weatherUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}` +
        `&current=temperature_2m,precipitation,rain,wind_speed_10m,soil_moisture_0_to_1cm` +
        `&daily=precipitation_sum&forecast_days=1&timezone=auto`;

      const floodUrl =
        `https://flood-api.open-meteo.com/v1/flood?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}` +
        `&daily=river_discharge&forecast_days=1`;

      const [weatherData, floodData] = await Promise.all([
        fetchJsonWithTimeout(weatherUrl, 6000),
        fetchJsonWithTimeout(floodUrl, 6000),
      ]);

      const hasLive = Boolean(weatherData?.current || floodData?.daily);
      const rainfallMm = Number(
        (weatherData?.current?.rain ?? weatherData?.current?.precipitation ?? 0).toFixed(1),
      );
      const rainfall24hMm = Number((weatherData?.daily?.precipitation_sum?.[0] ?? rainfallMm).toFixed(1));
      const windSpeedKmh = Number((weatherData?.current?.wind_speed_10m ?? 10).toFixed(1));
      const temperatureC = Number((weatherData?.current?.temperature_2m ?? 28).toFixed(1));
      const rawSoil = Number(weatherData?.current?.soil_moisture_0_to_1cm ?? 0.25);
      const soilSaturationPct = Math.min(100, Math.max(5, Math.round(rawSoil * 100)));
      const riverDischargeM3s = Number((floodData?.daily?.river_discharge?.[0] ?? 18).toFixed(1));

      const threshold = evaluateThresholds(zone, {
        rainfallMm,
        rainfall24hMm,
        riverDischargeM3s,
        windSpeedKmh,
        soilSaturationPct,
      });

      const aiNote = await generateRiskExplanationAI(ai, {
        region: zone.region,
        hazard: threshold.hazard,
        riskLevel: threshold.riskLevel,
        rainfallMm,
        rainfall24hMm,
        riverDischargeM3s,
        windSpeedKmh,
        soilSaturationPct,
        thresholdTriggered: threshold.rule,
      });

      return {
        id: zone.id,
        predictedDisaster: threshold.hazard,
        riskLevel: threshold.riskLevel,
        region: zone.region,
        coordinates: { lat: zone.lat, lng: zone.lng },
        predictionBasis: aiNote.explanation,
        confidenceScore: threshold.confidence,
        sensorMetrics: {
          rainfallMm,
          rainfall24hMm,
          riverDischargeM3s,
          windSpeedKmh,
          soilSaturationPct,
          temperatureC,
        },
        thresholdTriggered: threshold.rule,
        aiProvider: aiNote.provider,
        dataSource: hasLive ? 'open-meteo' : 'fallback',
        forecastWindow: threshold.forecastWindow,
        issuedAt,
        recommendedActions: aiNote.actions,
      };
    }),
  );

  return results;
}
