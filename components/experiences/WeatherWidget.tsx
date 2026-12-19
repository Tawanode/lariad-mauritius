"use client";

import { useEffect, useState } from "react";
import {
  CloudSun,
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  Loader2,
  type LucideIcon,
} from "lucide-react";

interface WeatherState {
  temperature: number;
  condition: string;
  weathercode: number;
  updatedAt: string;
}

const CACHE_KEY = "escale-vanille-weather-faaa";
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function mapWeatherCode(code: number): { condition: string; Icon: LucideIcon } {
  if (code === 0) return { condition: "Clear sky", Icon: Sun };
  if (code >= 1 && code <= 3) return { condition: "Partly cloudy", Icon: CloudSun };
  if (code === 45 || code === 48) return { condition: "Foggy", Icon: CloudFog };
  if (code >= 51 && code <= 67) return { condition: "Tropical rain", Icon: CloudRain };
  if (code >= 71 && code <= 77) return { condition: "Overcast", Icon: Cloud };
  if (code >= 80 && code <= 82) return { condition: "Tropical showers", Icon: CloudRain };
  if (code >= 95) return { condition: "Thunderstorm", Icon: CloudLightning };
  return { condition: "Fair conditions", Icon: Sun };
}

function formatUpdatedTime(date: Date): string {
  try {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadWeather() {
      try {
        const cachedRaw = sessionStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as {
            ts: number;
            data: WeatherState;
          };
          if (Date.now() - cached.ts < CACHE_TTL_MS && cached.data) {
            if (active) setWeather(cached.data);
            return;
          }
        }
      } catch {
        // Ignore sessionStorage access or parse issues
      }

      try {
        // Fa'a'ā, Tahiti coordinates: -17.54, -149.61
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=-17.54&longitude=-149.61&current_weather=true"
        );
        if (!res.ok) throw new Error("Weather request failed");

        const json = (await res.json()) as {
          current_weather?: { temperature: number; weathercode: number };
        };
        if (!json.current_weather) throw new Error("Missing weather data");

        const { temperature, weathercode } = json.current_weather;
        const { condition } = mapWeatherCode(weathercode);
        const nextState: WeatherState = {
          temperature: Math.round(temperature),
          condition,
          weathercode,
          updatedAt: formatUpdatedTime(new Date()),
        };

        try {
          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), data: nextState })
          );
        } catch {
          // Ignore storage quota errors
        }

        if (active) setWeather(nextState);
      } catch {
        if (active) setError(true);
      }
    }

    loadWeather();
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-3 px-4 py-2.5 min-h-[56px] rounded-[6px] border border-[#E6D4B7]/85 bg-[#F8F5EE] max-w-full"
      >
        <CloudSun
          className="w-5 h-5 text-[#62685F] shrink-0"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="font-button text-xs text-[#62685F]">
          Live weather for Fa&apos;a&apos;ā, Tahiti is currently unavailable.
        </p>
      </div>
    );
  }

  if (!weather) {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-3 px-4 py-2.5 min-h-[56px] rounded-[6px] border border-[#E6D4B7]/85 bg-[#F8F5EE] max-w-full"
      >
        <Loader2
          className="w-5 h-5 text-[#263E32] animate-spin motion-reduce:animate-none shrink-0"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="font-button text-[11px] uppercase tracking-[0.14em] text-[#62685F]">
            Fa&apos;a&apos;ā, Tahiti
          </p>
          <p className="font-button text-xs text-[#62685F]">
            Loading current conditions…
          </p>
        </div>
      </div>
    );
  }

  const { Icon } = mapWeatherCode(weather.weathercode);

  return (
    <div
      aria-label={`Current weather in Fa'a'ā, Tahiti: ${weather.temperature} degrees Celsius, ${weather.condition}`}
      className="inline-flex items-center gap-3.5 px-4 py-2.5 min-h-[56px] rounded-[6px] border border-[#E6D4B7]/85 bg-[#F8F5EE] max-w-full"
    >
      <Icon
        className="w-6 h-6 text-[#263E32] shrink-0"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
        <span className="font-display text-2xl leading-none text-[#232923] font-medium">
          {weather.temperature}°C
        </span>
        <span className="font-button text-xs sm:text-[13px] text-[#232923] font-medium">
          {weather.condition}
        </span>
        <span className="font-button text-[11px] uppercase tracking-[0.12em] text-[#62685F]">
          Fa&apos;a&apos;ā, Tahiti
          {weather.updatedAt ? ` · Updated ${weather.updatedAt}` : ""}
        </span>
      </div>
    </div>
  );
}
