import { readJsonResponseSafely } from './safeFetch';

export interface BatteryStatusInfo {
  supported: boolean;
  levelPercent: number | null;
  charging: boolean | null;
}

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
}

let activeTorchStream: MediaStream | null = null;

export async function setHardwareTorch(
  enabled: boolean
): Promise<{ hardwareTorch: boolean; message: string }> {
  if (!enabled) {
    if (activeTorchStream) {
      activeTorchStream.getTracks().forEach((track) => track.stop());
      activeTorchStream = null;
    }
    return { hardwareTorch: true, message: 'Torch off' };
  }

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    return {
      hardwareTorch: false,
      message: 'Hardware torch unavailable; using Screen Beacon.',
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    const track = stream.getVideoTracks()[0];
    const capabilities = track?.getCapabilities?.() as
      | (MediaTrackCapabilities & { torch?: boolean })
      | undefined;

    if (track && capabilities?.torch) {
      await track.applyConstraints({
        advanced: [{ torch: true } as MediaTrackConstraintSet],
      });
      activeTorchStream = stream;
      return { hardwareTorch: true, message: 'Hardware rear flash active' };
    }

    stream.getTracks().forEach((t) => t.stop());
    return {
      hardwareTorch: false,
      message: 'Hardware torch not exposed on this browser; using Screen Beacon.',
    };
  } catch {
    return {
      hardwareTorch: false,
      message: 'Camera permission unavailable; using Screen Beacon.',
    };
  }
}

export async function readBatteryStatus(): Promise<BatteryStatusInfo> {
  if (typeof navigator === 'undefined') {
    return { supported: false, levelPercent: null, charging: null };
  }
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<{
      level: number;
      charging: boolean;
    }>;
  };
  if (!nav.getBattery) {
    return { supported: false, levelPercent: null, charging: null };
  }
  try {
    const battery = await nav.getBattery();
    return {
      supported: true,
      levelPercent: Math.round(battery.level * 100),
      charging: battery.charging,
    };
  } catch {
    return { supported: false, levelPercent: null, charging: null };
  }
}

export function fetchCurrentLocation(): Promise<LocationResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS Geolocation is not supported in this browser.'));
      return;
    }

    const onSuccess = (pos: GeolocationPosition) => {
      resolve({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracyMeters: Math.round(pos.coords.accuracy),
      });
    };

    // Try fast cached / Wi-Fi / cell location first so mobile phones respond quickly indoors
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      () => {
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (err) => {
            reject(new Error(err.message || 'Location permission denied.'));
          },
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 120000 }
    );
  });
}

export function triggerVibration(pattern: number | number[] = [100, 50, 100]): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    return navigator.vibrate(pattern);
  }
  return false;
}

export interface WeatherInfo {
  temperatureC: number;
  windSpeedKmh: number;
  humidityPercent: number;
  conditionEn: string;
  conditionHi: string;
  usedFallbackLocation: boolean;
}

function mapWeatherCode(code: number): { en: string; hi: string } {
  if (code === 0) return { en: 'Clear sky', hi: 'साफ़ आसमान' };
  if (code <= 3) return { en: 'Partly cloudy', hi: 'आंशिक रूप से बादल' };
  if (code <= 48) return { en: 'Foggy', hi: 'कोहरा' };
  if (code <= 57) return { en: 'Light drizzle', hi: 'हल्की बूंदाबांदी' };
  if (code <= 67) return { en: 'Rain', hi: 'बारिश' };
  if (code <= 77) return { en: 'Snow', hi: 'बर्फ़बारी' };
  if (code <= 82) return { en: 'Rain showers', hi: 'तेज़ बौछारें' };
  if (code >= 95) return { en: 'Thunderstorm', hi: 'आंधी-तूफ़ान' };
  return { en: 'Cloudy', hi: 'बादल छाए हैं' };
}

export async function fetchLiveWeather(): Promise<WeatherInfo> {
  let lat = 28.6139;
  let lon = 77.209;
  let usedFallbackLocation = true;

  try {
    const loc = await fetchCurrentLocation();
    lat = loc.latitude;
    lon = loc.longitude;
    usedFallbackLocation = false;
  } catch {
    // Fallback to New Delhi if GPS permission is denied or unavailable
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(
    4
  )}&longitude=${lon.toFixed(
    4
  )}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
  const res = await fetch(url);
  const parsed = await readJsonResponseSafely<{
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
  }>(res);
  if (!parsed.ok || !parsed.data) {
    throw new Error(parsed.errorMessage || 'Weather service unavailable.');
  }
  const current = parsed.data.current ?? {};
  const mapped = mapWeatherCode(Number(current.weather_code ?? 0));
  return {
    temperatureC: Math.round(Number(current.temperature_2m ?? 0)),
    windSpeedKmh: Math.round(Number(current.wind_speed_10m ?? 0)),
    humidityPercent: Math.round(Number(current.relative_humidity_2m ?? 0)),
    conditionEn: mapped.en,
    conditionHi: mapped.hi,
    usedFallbackLocation,
  };
}
