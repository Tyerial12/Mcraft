import type { DayNightState, WeatherKind, WeatherState } from '../types/game.ts';
import { isBloodMoonNight } from './progressionBalance.ts';

/**
 * Authentic Minecraft & FTB Modded 20-Minute Day/Night Cycle (24,000 Minecraft Ticks):
 * - Full 24,000-tick cycle = 20 real-life minutes (1,200,000 ms; 20 ticks = 1 second).
 * - Daylight Window (0t .. 12,000t / 06:00 .. 18:00) = 10 minutes (600,000 ms)
 * - Nightfall Window (12,000t .. 24,000t / 18:00 .. 06:00) = 10 minutes (600,000 ms)
 * - Includes 8 Minecraft Lunar Phases + FTB Blood Moon events (Night 7+, every 7 nights)!
 */
export const SIX_HOURS_MS = 10 * 60 * 1000; // 10-minute half-cycle (12,000 Minecraft ticks)
export const TWELVE_HOURS_MS = 20 * 60 * 1000; // 20-minute full cycle (24,000 Minecraft ticks)
export const MINECRAFT_TICKS_PER_DAY = 24000;

export const MINECRAFT_MOON_PHASES = [
  'Full Moon',
  'Waning Gibbous',
  'Third Quarter',
  'Waning Crescent',
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
] as const;

export const WEATHER_GRACE_MS = 5 * 60 * 1000; // 5-minute clear opening
export const WEATHER_WINDOW_MS = 4 * 60 * 1000; // 4-minute calmer weather windows

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

function formatWeatherDuration(ms: number): string {
  return formatDuration(ms);
}

function formatMinecraftClock(ticks: number): string {
  // In Minecraft: 0 ticks = 06:00 AM, 6000 ticks = 12:00 PM, 12000 ticks = 18:00 PM, 18000 ticks = 00:00 AM
  const shiftedTicks = (ticks + 6000) % 24000;
  const totalMinutes = Math.floor((shiftedTicks / 24000) * 24 * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const mins = Math.floor((totalMinutes % 60) / 10) * 10;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function hashWeatherRoll(seed: number, windowIndex: number): number {
  let h = (Math.imul(seed | 0, 374761393) ^ Math.imul(windowIndex + 17, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h % 10000) / 10000;
}

function resolveRawWeatherKind(seed: number, windowIndex: number): WeatherKind {
  const r = hashWeatherRoll(seed, windowIndex);
  if (r < 0.56) return 'clear';
  if (r < 0.81) return 'light_rain';
  return 'fog';
}

function blendHexColors(baseHex: string, tintHex: string, factor: number): string {
  const t = Math.max(0, Math.min(1, factor));
  const b = parseInt(baseHex.replace('#', ''), 16);
  const c = parseInt(tintHex.replace('#', ''), 16);
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const cr = (c >> 16) & 255;
  const cg = (c >> 8) & 255;
  const cb = c & 255;
  const rr = Math.round(br + (cr - br) * t);
  const rg = Math.round(bg + (cg - bg) * t);
  const rb = Math.round(bb + (cb - bb) * t);
  return `#${((1 << 24) | (rr << 16) | (rg << 8) | rb).toString(16).slice(1)}`;
}

export function getWeatherState(
  nowMs: number = Date.now(),
  worldCreatedAtMs?: number,
  worldSeed: number = 1001,
  weatherOverride?: WeatherKind | null
): WeatherState {
  const elapsedMs =
    typeof worldCreatedAtMs === 'number' && Number.isFinite(worldCreatedAtMs)
      ? Math.max(0, nowMs - worldCreatedAtMs)
      : 0;

  let kind: WeatherKind = 'clear';
  let msUntilNextChange = WEATHER_GRACE_MS;

  if (weatherOverride === 'clear' || weatherOverride === 'light_rain' || weatherOverride === 'fog') {
    kind = weatherOverride;
    msUntilNextChange = WEATHER_WINDOW_MS;
  } else if (elapsedMs < WEATHER_GRACE_MS) {
    kind = 'clear';
    msUntilNextChange = WEATHER_GRACE_MS - elapsedMs;
  } else {
    const postGrace = elapsedMs - WEATHER_GRACE_MS;
    const windowIndex = Math.floor(postGrace / WEATHER_WINDOW_MS);
    const windowOffset = postGrace % WEATHER_WINDOW_MS;
    msUntilNextChange = WEATHER_WINDOW_MS - windowOffset;

    const currentRoll = resolveRawWeatherKind(worldSeed, windowIndex);
    if (
      currentRoll !== 'clear' &&
      windowIndex >= 2 &&
      resolveRawWeatherKind(worldSeed, windowIndex - 1) !== 'clear' &&
      resolveRawWeatherKind(worldSeed, windowIndex - 2) !== 'clear'
    ) {
      kind = 'clear';
    } else {
      kind = currentRoll;
    }
  }

  if (kind === 'light_rain') {
    return {
      kind: 'light_rain',
      label: 'Light Rain',
      shortLabel: 'Rain',
      solarMultiplier: 0.4,
      boilerFuelBurnMultiplier: 1.35,
      fogNearFactor: 0.72,
      fogFarFactor: 0.76,
      rainIntensity: 0.72,
      msUntilNextChange,
      formattedTimeRemaining: formatWeatherDuration(msUntilNextChange),
    };
  }

  if (kind === 'fog') {
    return {
      kind: 'fog',
      label: 'Dense Fog',
      shortLabel: 'Fog',
      solarMultiplier: 0.55,
      boilerFuelBurnMultiplier: 1.2,
      fogNearFactor: 0.34,
      fogFarFactor: 0.46,
      rainIntensity: 0,
      msUntilNextChange,
      formattedTimeRemaining: formatWeatherDuration(msUntilNextChange),
    };
  }

  return {
    kind: 'clear',
    label: 'Clear Skies',
    shortLabel: 'Clear',
    solarMultiplier: 1.0,
    boilerFuelBurnMultiplier: 1.0,
    fogNearFactor: 1.0,
    fogFarFactor: 1.0,
    rainIntensity: 0,
    msUntilNextChange,
    formattedTimeRemaining: formatWeatherDuration(msUntilNextChange),
  };
}

export function computeSleepOffsetToDawn(
  nowMs: number,
  worldCreatedAtMs?: number,
  currentOffsetMs: number = 0
): number {
  const baseElapsed =
    typeof worldCreatedAtMs === 'number' && Number.isFinite(worldCreatedAtMs)
      ? Math.max(0, nowMs - worldCreatedAtMs)
      : 0;
  const totalElapsed = baseElapsed + Math.max(0, currentOffsetMs);
  const cyclePos = totalElapsed % TWELVE_HOURS_MS;
  const targetDayPos = Math.ceil(SIX_HOURS_MS * 0.085);
  const delta =
    cyclePos < targetDayPos
      ? targetDayPos - cyclePos
      : TWELVE_HOURS_MS - cyclePos + targetDayPos;
  return Math.max(0, currentOffsetMs) + delta;
}

export function computeTimeOffsetForTarget(
  nowMs: number,
  worldCreatedAtMs: number | undefined,
  currentOffsetMs: number = 0,
  target: 'day' | 'night' | 'dawn' | 'dusk'
): number {
  const baseElapsed =
    typeof worldCreatedAtMs === 'number' && Number.isFinite(worldCreatedAtMs)
      ? Math.max(0, nowMs - worldCreatedAtMs)
      : 0;
  const safeCurrent = Math.max(0, currentOffsetMs || 0);
  const totalElapsed = baseElapsed + safeCurrent;
  const cyclePos = totalElapsed % TWELVE_HOURS_MS;

  let targetPos = Math.ceil(SIX_HOURS_MS * 0.14); // 1000t morning Day
  if (target === 'dawn') {
    targetPos = Math.ceil(SIX_HOURS_MS * 0.03); // 350t Sunrise
  } else if (target === 'dusk') {
    targetPos = Math.floor(SIX_HOURS_MS * 0.93); // 11200t Sunset
  } else if (target === 'night') {
    targetPos = SIX_HOURS_MS + Math.ceil(SIX_HOURS_MS * 0.12); // 13400t Night
  }

  let delta =
    cyclePos <= targetPos
      ? targetPos - cyclePos
      : TWELVE_HOURS_MS - cyclePos + targetPos;
  if (target === 'dawn' && totalElapsed + delta < TWELVE_HOURS_MS) {
    delta += TWELVE_HOURS_MS;
  }
  return safeCurrent + delta;
}

export function canSleepAtTime(
  nowMs: number = Date.now(),
  worldCreatedAtMs?: number,
  worldSeed: number = 1001,
  timeOffsetMs: number = 0
): boolean {
  return getDayNightState(nowMs, worldCreatedAtMs, worldSeed, timeOffsetMs).isNight;
}

export function getDayNightState(
  nowMs: number = Date.now(),
  worldCreatedAtMs?: number,
  worldSeed: number = 1001,
  timeOffsetMs: number = 0,
  weatherOverride?: WeatherKind | null
): DayNightState {
  const baseElapsed =
    typeof worldCreatedAtMs === 'number' && Number.isFinite(worldCreatedAtMs)
      ? Math.max(0, nowMs - worldCreatedAtMs)
      : 0;
  const elapsedMs = baseElapsed + Math.max(0, timeOffsetMs || 0);

  const weather = getWeatherState(nowMs, worldCreatedAtMs, worldSeed, weatherOverride);

  const cycleNumber = Math.floor(elapsedMs / TWELVE_HOURS_MS);
  const minecraftDay = cycleNumber + 1;
  const cyclePos = elapsedMs % TWELVE_HOURS_MS;
  const cycleProgress = cyclePos / TWELVE_HOURS_MS;
  const minecraftTicks = Math.floor(cycleProgress * MINECRAFT_TICKS_PER_DAY);
  const clockLabel = formatMinecraftClock(minecraftTicks);
  const moonPhaseName = MINECRAFT_MOON_PHASES[cycleNumber % MINECRAFT_MOON_PHASES.length];

  const isNight = cyclePos >= SIX_HOURS_MS;
  // FTB Blood Moon triggers on Night 7+ and repeats every 7 nights (protected during early game)
  const isBloodMoon = isNight && isBloodMoonNight(cycleNumber, worldSeed);

  const phaseElapsed = isNight ? cyclePos - SIX_HOURS_MS : cyclePos;
  const progress = phaseElapsed / SIX_HOURS_MS; // 0..1 within current 10m half-cycle
  const msUntilNextTransition = SIX_HOURS_MS - phaseElapsed;

  let phase: DayNightState['phase'] = isNight ? 'night' : 'day';
  if (!isNight && cycleNumber > 0 && progress < 0.08) phase = 'dawn';
  else if (!isNight && progress > 0.9) phase = 'dusk';

  let baseSolarEfficiency = 0;
  let sunElevation = 0.14;
  let skyHex = isBloodMoon ? '#24080d' : '#0a1122';
  let fogHex = isBloodMoon ? '#310b12' : '#0e172c';
  let sunHex = isBloodMoon ? '#f43f5e' : '#8fb4e8';
  let ambientIntensity = isBloodMoon ? 0.3 : 0.34;
  let sunIntensity = isBloodMoon ? 0.48 : 0.42;
  let cycleLabel = isBloodMoon
    ? `Blood Moon (${clockLabel}) · Dawn in ${formatDuration(msUntilNextTransition)}`
    : `Night · ${moonPhaseName} (${clockLabel}) · Dawn in ${formatDuration(msUntilNextTransition)}`;

  if (phase === 'day') {
    const sunArc = Math.sin(progress * Math.PI);
    baseSolarEfficiency = Math.max(0.65, Math.min(1, 0.55 + sunArc * 0.5));
    sunElevation = 0.45 + sunArc * 0.55;
    skyHex = '#78a7ff';
    fogHex = '#b5d2ff';
    sunHex = '#fff6db';
    ambientIntensity = 0.85;
    sunIntensity = 1.4;
    cycleLabel = `Day ${minecraftDay} (${clockLabel}) · Sunset in ${formatDuration(msUntilNextTransition)}`;
  } else if (phase === 'dawn' || phase === 'dusk') {
    baseSolarEfficiency = 0.45;
    sunElevation = 0.24;
    skyHex = '#d97e4a';
    fogHex = '#c8734d';
    sunHex = '#ffb673';
    ambientIntensity = 0.58;
    sunIntensity = 0.96;
    cycleLabel = `${phase === 'dawn' ? 'Sunrise' : 'Sunset'} (${clockLabel}) · ${formatDuration(msUntilNextTransition)}`;
  }

  if (weather.kind === 'light_rain') {
    const rainSky = isNight ? '#0e1726' : '#6f849c';
    const rainFog = isNight ? '#152236' : '#859bb3';
    skyHex = blendHexColors(skyHex, rainSky, isNight ? 0.65 : 0.72);
    fogHex = blendHexColors(fogHex, rainFog, isNight ? 0.7 : 0.76);
    sunHex = blendHexColors(sunHex, '#b8cde0', 0.55);
    sunIntensity = Number((sunIntensity * 0.52).toFixed(2));
    ambientIntensity = Number((ambientIntensity * 0.82).toFixed(2));
  } else if (weather.kind === 'fog') {
    const fogSky = isNight ? '#1b2638' : '#b4c5d4';
    const fogMist = isNight ? '#223047' : '#c4d2de';
    skyHex = blendHexColors(skyHex, fogSky, isNight ? 0.7 : 0.78);
    fogHex = blendHexColors(fogHex, fogMist, isNight ? 0.75 : 0.84);
    sunHex = blendHexColors(sunHex, '#dbe4ec', 0.5);
    sunIntensity = Number((sunIntensity * 0.6).toFixed(2));
    ambientIntensity = Number((ambientIntensity * 0.9).toFixed(2));
  }

  const solarEfficiency = Number((baseSolarEfficiency * weather.solarMultiplier).toFixed(3));

  return {
    phase,
    isNight,
    cycleProgress,
    sunElevation,
    baseSolarEfficiency,
    solarEfficiency,
    weather,
    skyHex,
    fogHex,
    sunHex,
    ambientIntensity,
    sunIntensity,
    msUntilNextTransition,
    formattedTimeRemaining: formatDuration(msUntilNextTransition),
    cycleLabel,
    minecraftDay,
    minecraftTicks,
    clockLabel,
    moonPhaseName,
    isBloodMoon,
  };
}
