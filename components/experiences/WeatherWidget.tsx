"use client";

import { useEffect, useState } from "react";
import { CloudSun, Sun, Cloud, CloudRain, CloudLightning, CloudFog, Loader2 } from "lucide-react";

interface WeatherData {
  temperature: number;
  condition: string;
  Icon: any;
}

export default function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchWeather() {
      try {
        // Ella coordinates: 6.8687, 81.0470
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=6.8687&longitude=81.0470&current_weather=true"
        );
        if (!res.ok) throw new Error("Failed to fetch weather");
        
        const data = await res.json();
        const { temperature, weathercode } = data.current_weather;
        
        // Map WMO weather codes to conditions and icons
        let condition = "Clear sky";
        let Icon = Sun;

        if (weathercode === 0) {
          condition = "Clear sky";
          Icon = Sun;
        } else if (weathercode >= 1 && weathercode <= 3) {
          condition = "Partly cloudy";
          Icon = CloudSun;
        } else if (weathercode === 45 || weathercode === 48) {
          condition = "Foggy";
          Icon = CloudFog;
        } else if (weathercode >= 51 && weathercode <= 67) {
          condition = "Rainy";
          Icon = CloudRain;
        } else if (weathercode >= 71 && weathercode <= 77) {
          condition = "Snow";
          Icon = Cloud; // Rare in Sri Lanka!
        } else if (weathercode >= 80 && weathercode <= 82) {
          condition = "Rain showers";
          Icon = CloudRain;
        } else if (weathercode >= 95) {
          condition = "Thunderstorm";
          Icon = CloudLightning;
        }

        setWeather({ temperature: Math.round(temperature), condition, Icon });
      } catch (err) {
        console.error(err);
        setError(true);
      }
    }

    fetchWeather();
  }, []);

  if (error) {
    return (
      <div className="mt-8 p-6 bg-white rounded-2xl shadow-sm border border-warm-sand/30 flex items-center gap-6 w-max">
        <CloudSun className="w-12 h-12 text-coral-accent opacity-50" />
        <div>
          <p className="font-sans text-sm text-deep-charcoal/50 uppercase tracking-wider">Current Weather</p>
          <div className="flex items-end gap-2">
            <span className="font-sans text-deep-charcoal/70 pb-1">Weather unavailable</span>
          </div>
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="mt-8 p-6 bg-white rounded-2xl shadow-sm border border-warm-sand/30 flex items-center gap-6 w-max">
        <Loader2 className="w-12 h-12 text-coral-accent animate-spin" />
        <div>
          <p className="font-sans text-sm text-deep-charcoal/50 uppercase tracking-wider">Current Weather</p>
          <div className="flex items-end gap-2">
            <span className="font-sans text-deep-charcoal/70 pb-1">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  const { Icon, temperature, condition } = weather;

  return (
    <div className="mt-8 p-6 bg-white rounded-2xl shadow-sm border border-warm-sand/30 flex items-center gap-6 w-max">
      <Icon className="w-12 h-12 text-coral-accent" />
      <div>
        <p className="font-sans text-sm text-deep-charcoal/50 uppercase tracking-wider">Current Weather</p>
        <div className="flex items-end gap-2">
          <span className="font-display text-3xl text-deep-charcoal">{temperature}°C</span>
          <span className="font-sans text-deep-charcoal/70 pb-1">{condition}</span>
        </div>
      </div>
    </div>
  );
}
