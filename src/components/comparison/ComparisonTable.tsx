import React from 'react';
import { ArrowUp, ArrowDown, Minus, Wind, Droplets, Gauge, Thermometer, Cloud, Activity } from 'lucide-react';
import { ComparisonData, formatLocationDisplay } from '@/hooks/useLocationComparison';
import { cn } from '@/lib/utils';

interface ComparisonTableProps {
  dataA: ComparisonData | null;
  dataB: ComparisonData | null;
  isLoading: boolean;
}

const getAQIColor = (aqi: number) => {
  switch (aqi) {
    case 1: return 'text-green-500 bg-green-500/10';
    case 2: return 'text-yellow-500 bg-yellow-500/10';
    case 3: return 'text-orange-500 bg-orange-500/10';
    case 4: return 'text-red-500 bg-red-500/10';
    case 5: return 'text-purple-500 bg-purple-500/10';
    default: return 'text-muted-foreground bg-muted';
  }
};

const getAQILabel = (aqi: number) => {
  switch (aqi) {
    case 1: return 'Good';
    case 2: return 'Fair';
    case 3: return 'Moderate';
    case 4: return 'Poor';
    case 5: return 'Very Poor';
    default: return 'Unknown';
  }
};

interface MetricRowProps {
  icon: React.ReactNode;
  label: string;
  valueA: string | number;
  valueB: string | number;
  numericA: number;
  numericB: number;
  unit?: string;
  lowerIsBetter?: boolean;
  colorClassA?: string;
  colorClassB?: string;
}

const MetricRow: React.FC<MetricRowProps> = ({
  icon,
  label,
  valueA,
  valueB,
  numericA,
  numericB,
  unit = '',
  lowerIsBetter = false,
  colorClassA,
  colorClassB,
}) => {
  const diff = numericA - numericB;
  const betterIsA = lowerIsBetter ? diff < 0 : diff > 0;
  const betterIsB = lowerIsBetter ? diff > 0 : diff < 0;

  return (
    <tr className="border-b border-border last:border-0">
      <td className="py-3 px-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          {icon}
          <span className="font-medium">{label}</span>
        </div>
      </td>
      <td className="py-3 px-4 text-center">
        <div className={cn(
          "inline-flex items-center gap-1 px-2 py-1 rounded-md",
          colorClassA || (betterIsA && "bg-green-500/10 text-green-600")
        )}>
          <span className="font-semibold">{valueA}{unit}</span>
          {diff !== 0 && betterIsA && <ArrowUp className="h-3 w-3 text-green-500" />}
        </div>
      </td>
      <td className="py-3 px-4 text-center">
        <div className={cn(
          "inline-flex items-center gap-1 px-2 py-1 rounded-md",
          colorClassB || (betterIsB && "bg-green-500/10 text-green-600")
        )}>
          <span className="font-semibold">{valueB}{unit}</span>
          {diff !== 0 && betterIsB && <ArrowUp className="h-3 w-3 text-green-500" />}
        </div>
      </td>
      <td className="py-3 px-4 text-center">
        {diff === 0 ? (
          <Minus className="h-4 w-4 text-muted-foreground mx-auto" />
        ) : (
          <span className={cn(
            "text-sm font-medium",
            (lowerIsBetter ? diff < 0 : diff > 0) ? "text-blue-500" : "text-orange-500"
          )}>
            {diff > 0 ? '+' : ''}{diff.toFixed(1)}{unit}
          </span>
        )}
      </td>
    </tr>
  );
};

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  dataA,
  dataB,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-8 animate-pulse">
        <div className="h-8 bg-muted rounded w-1/3 mb-6"></div>
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-muted rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!dataA || !dataB) {
    return (
      <div className="bg-card rounded-xl border border-border p-8 text-center">
        <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Select two locations and click Compare to see results</p>
      </div>
    );
  }

  // Use the canonical location display format: City, State, Country
  const locationDisplayA = formatLocationDisplay(dataA.location);
  const locationDisplayB = formatLocationDisplay(dataB.location);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/50">
        <h3 className="text-lg font-semibold">Live Comparison</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-muted/30">
              <th className="py-3 px-4 text-left font-medium text-muted-foreground">Metric</th>
              <th className="py-3 px-4 text-center font-medium">
                <div className="flex flex-col items-center">
                  <span className="text-blue-500 truncate max-w-[200px]" title={locationDisplayA}>
                    {locationDisplayA}
                  </span>
                  <span className="text-xs text-muted-foreground/70">
                    {dataA.location.lat.toFixed(2)}°, {dataA.location.lon.toFixed(2)}°
                  </span>
                </div>
              </th>
              <th className="py-3 px-4 text-center font-medium">
                <div className="flex flex-col items-center">
                  <span className="text-emerald-500 truncate max-w-[200px]" title={locationDisplayB}>
                    {locationDisplayB}
                  </span>
                  <span className="text-xs text-muted-foreground/70">
                    {dataB.location.lat.toFixed(2)}°, {dataB.location.lon.toFixed(2)}°
                  </span>
                </div>
              </th>
              <th className="py-3 px-4 text-center font-medium text-muted-foreground">Difference</th>
            </tr>
          </thead>
          <tbody>
            <MetricRow
              icon={<Activity className="h-4 w-4" />}
              label="AQI Level"
              valueA={`${dataA.aqi.aqi} (${getAQILabel(dataA.aqi.aqi)})`}
              valueB={`${dataB.aqi.aqi} (${getAQILabel(dataB.aqi.aqi)})`}
              numericA={dataA.aqi.aqi}
              numericB={dataB.aqi.aqi}
              lowerIsBetter
              colorClassA={getAQIColor(dataA.aqi.aqi)}
              colorClassB={getAQIColor(dataB.aqi.aqi)}
            />
            <MetricRow
              icon={<Thermometer className="h-4 w-4" />}
              label="Temperature"
              valueA={dataA.weather.temp.toFixed(1)}
              valueB={dataB.weather.temp.toFixed(1)}
              numericA={dataA.weather.temp}
              numericB={dataB.weather.temp}
              unit="°C"
            />
            <MetricRow
              icon={<Droplets className="h-4 w-4" />}
              label="Humidity"
              valueA={dataA.weather.humidity}
              valueB={dataB.weather.humidity}
              numericA={dataA.weather.humidity}
              numericB={dataB.weather.humidity}
              unit="%"
            />
            <MetricRow
              icon={<Wind className="h-4 w-4" />}
              label="Wind Speed"
              valueA={dataA.weather.wind_speed.toFixed(1)}
              valueB={dataB.weather.wind_speed.toFixed(1)}
              numericA={dataA.weather.wind_speed}
              numericB={dataB.weather.wind_speed}
              unit=" m/s"
            />
            <MetricRow
              icon={<Gauge className="h-4 w-4" />}
              label="Pressure"
              valueA={dataA.weather.pressure}
              valueB={dataB.weather.pressure}
              numericA={dataA.weather.pressure}
              numericB={dataB.weather.pressure}
              unit=" hPa"
            />
            <MetricRow
              icon={<Cloud className="h-4 w-4" />}
              label="PM2.5"
              valueA={dataA.aqi.pm25.toFixed(1)}
              valueB={dataB.aqi.pm25.toFixed(1)}
              numericA={dataA.aqi.pm25}
              numericB={dataB.aqi.pm25}
              unit=" µg/m³"
              lowerIsBetter
            />
            <MetricRow
              icon={<Cloud className="h-4 w-4" />}
              label="PM10"
              valueA={dataA.aqi.pm10.toFixed(1)}
              valueB={dataB.aqi.pm10.toFixed(1)}
              numericA={dataA.aqi.pm10}
              numericB={dataB.aqi.pm10}
              unit=" µg/m³"
              lowerIsBetter
            />
            <MetricRow
              icon={<Cloud className="h-4 w-4" />}
              label="O₃ (Ozone)"
              valueA={dataA.aqi.o3.toFixed(1)}
              valueB={dataB.aqi.o3.toFixed(1)}
              numericA={dataA.aqi.o3}
              numericB={dataB.aqi.o3}
              unit=" µg/m³"
              lowerIsBetter
            />
            <MetricRow
              icon={<Cloud className="h-4 w-4" />}
              label="NO₂"
              valueA={dataA.aqi.no2.toFixed(1)}
              valueB={dataB.aqi.no2.toFixed(1)}
              numericA={dataA.aqi.no2}
              numericB={dataB.aqi.no2}
              unit=" µg/m³"
              lowerIsBetter
            />
          </tbody>
        </table>
      </div>
      <div className="p-3 border-t border-border bg-muted/30 flex justify-between text-xs text-muted-foreground">
        <span>Last updated: {new Date(dataA.timestamp).toLocaleTimeString()}</span>
        <span className="flex items-center gap-1">
          <ArrowUp className="h-3 w-3 text-green-500" /> indicates better value
        </span>
      </div>
    </div>
  );
};
