import React, { forwardRef } from 'react';
import { ComparisonData, HistoricalData, formatLocationDisplay } from '@/hooks/useLocationComparison';
import { Activity, Thermometer, Droplets, Wind, Gauge, Cloud, TrendingUp, Calendar, MapPin } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface PrintableReportProps {
  dataA: ComparisonData | null;
  dataB: ComparisonData | null;
  historicalA: HistoricalData | null;
  historicalB: HistoricalData | null;
  liveInsights: string[];
  historicalInsights: string[];
}

const getAQIColor = (aqi: number) => {
  switch (aqi) {
    case 1: return '#22c55e';
    case 2: return '#eab308';
    case 3: return '#f97316';
    case 4: return '#ef4444';
    case 5: return '#a855f7';
    default: return '#6b7280';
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

export const PrintableReport = forwardRef<HTMLDivElement, PrintableReportProps>(({
  dataA,
  dataB,
  historicalA,
  historicalB,
  liveInsights,
  historicalInsights,
}, ref) => {
  const locationNameA = dataA ? formatLocationDisplay(dataA.location) : 'Location A';
  const locationNameB = dataB ? formatLocationDisplay(dataB.location) : 'Location B';

  const mergedData = React.useMemo(() => {
    if (!historicalA?.data || !historicalB?.data) return [];

    const dataMap = new Map<string, any>();

    historicalA.data.forEach((item) => {
      const date = new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dataMap.set(date, {
        date,
        aqiA: item.aqi,
        tempA: item.temp,
        pm25A: item.pm25,
      });
    });

    historicalB.data.forEach((item) => {
      const date = new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const existing = dataMap.get(date) || { date };
      dataMap.set(date, {
        ...existing,
        aqiB: item.aqi,
        tempB: item.temp,
        pm25B: item.pm25,
      });
    });

    return Array.from(dataMap.values()).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [historicalA, historicalB]);

  if (!dataA || !dataB) {
    return null;
  }

  const reportDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const metrics = [
    { label: 'AQI Level', icon: Activity, valueA: dataA.aqi.aqi, valueB: dataB.aqi.aqi, unit: '', isAQI: true },
    { label: 'Temperature', icon: Thermometer, valueA: dataA.weather.temp, valueB: dataB.weather.temp, unit: '°C' },
    { label: 'Humidity', icon: Droplets, valueA: dataA.weather.humidity, valueB: dataB.weather.humidity, unit: '%' },
    { label: 'Wind Speed', icon: Wind, valueA: dataA.weather.wind_speed, valueB: dataB.weather.wind_speed, unit: ' m/s' },
    { label: 'Pressure', icon: Gauge, valueA: dataA.weather.pressure, valueB: dataB.weather.pressure, unit: ' hPa' },
    { label: 'PM2.5', icon: Cloud, valueA: dataA.aqi.pm25, valueB: dataB.aqi.pm25, unit: ' µg/m³' },
    { label: 'PM10', icon: Cloud, valueA: dataA.aqi.pm10, valueB: dataB.aqi.pm10, unit: ' µg/m³' },
    { label: 'O₃ (Ozone)', icon: Cloud, valueA: dataA.aqi.o3, valueB: dataB.aqi.o3, unit: ' µg/m³' },
    { label: 'NO₂', icon: Cloud, valueA: dataA.aqi.no2, valueB: dataB.aqi.no2, unit: ' µg/m³' },
  ];

  return (
    <div 
      ref={ref} 
      className="bg-white text-gray-900 p-8 min-w-[800px]"
      style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
    >
      {/* Header */}
      <div className="border-b-2 border-gray-200 pb-6 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              AQI & Weather Comparison Report
            </h1>
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="h-4 w-4" />
              <span>Generated: {reportDate}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Data Source</div>
            <div className="font-semibold">OpenWeather API</div>
          </div>
        </div>
      </div>

      {/* Locations Summary */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-blue-800">Location A</span>
          </div>
          <div className="text-xl font-bold text-blue-900">{locationNameA}</div>
          <div className="text-sm text-blue-600 mt-1">
            Coordinates: {dataA.location.lat.toFixed(4)}°, {dataA.location.lon.toFixed(4)}°
          </div>
        </div>
        <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <span className="font-semibold text-emerald-800">Location B</span>
          </div>
          <div className="text-xl font-bold text-emerald-900">{locationNameB}</div>
          <div className="text-sm text-emerald-600 mt-1">
            Coordinates: {dataB.location.lat.toFixed(4)}°, {dataB.location.lon.toFixed(4)}°
          </div>
        </div>
      </div>

      {/* Current Conditions Comparison Table */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Current Conditions Comparison
        </h2>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 py-3 px-4 text-left font-semibold">Metric</th>
              <th className="border border-gray-300 py-3 px-4 text-center font-semibold text-blue-700">{locationNameA}</th>
              <th className="border border-gray-300 py-3 px-4 text-center font-semibold text-emerald-700">{locationNameB}</th>
              <th className="border border-gray-300 py-3 px-4 text-center font-semibold">Difference</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric, index) => {
              const diff = typeof metric.valueA === 'number' && typeof metric.valueB === 'number' 
                ? metric.valueA - metric.valueB 
                : 0;
              const Icon = metric.icon;
              
              return (
                <tr key={metric.label} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="border border-gray-300 py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-gray-500" />
                      <span className="font-medium">{metric.label}</span>
                    </div>
                  </td>
                  <td className="border border-gray-300 py-3 px-4 text-center">
                    <span 
                      className="font-semibold px-2 py-1 rounded"
                      style={metric.isAQI ? { 
                        backgroundColor: `${getAQIColor(metric.valueA)}20`,
                        color: getAQIColor(metric.valueA)
                      } : {}}
                    >
                      {typeof metric.valueA === 'number' ? metric.valueA.toFixed(1) : metric.valueA}
                      {metric.isAQI && ` (${getAQILabel(metric.valueA)})`}
                      {!metric.isAQI && metric.unit}
                    </span>
                  </td>
                  <td className="border border-gray-300 py-3 px-4 text-center">
                    <span 
                      className="font-semibold px-2 py-1 rounded"
                      style={metric.isAQI ? { 
                        backgroundColor: `${getAQIColor(metric.valueB)}20`,
                        color: getAQIColor(metric.valueB)
                      } : {}}
                    >
                      {typeof metric.valueB === 'number' ? metric.valueB.toFixed(1) : metric.valueB}
                      {metric.isAQI && ` (${getAQILabel(metric.valueB)})`}
                      {!metric.isAQI && metric.unit}
                    </span>
                  </td>
                  <td className="border border-gray-300 py-3 px-4 text-center font-medium">
                    {diff === 0 ? '—' : (
                      <span className={diff > 0 ? 'text-blue-600' : 'text-emerald-600'}>
                        {diff > 0 ? '+' : ''}{diff.toFixed(1)}{metric.unit}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-2 text-sm text-gray-500 text-right">
          Last updated: {new Date(dataA.timestamp).toLocaleString()}
        </div>
      </div>

      {/* Insights */}
      {(liveInsights.length > 0 || historicalInsights.length > 0) && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Key Insights
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {liveInsights.length > 0 && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h3 className="font-semibold text-blue-800 mb-2">Current Conditions</h3>
                <ul className="space-y-2">
                  {liveInsights.map((insight, i) => (
                    <li key={i} className="text-sm text-blue-900 flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {historicalInsights.length > 0 && (
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h3 className="font-semibold text-amber-800 mb-2">Historical Trends</h3>
                <ul className="space-y-2">
                  {historicalInsights.map((insight, i) => (
                    <li key={i} className="text-sm text-amber-900 flex items-start gap-2">
                      <span className="text-amber-500 mt-1">•</span>
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Charts */}
      {mergedData.length > 0 && (
        <div className="space-y-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Historical Trend Charts</h2>
          
          {/* AQI Trend */}
          <div>
            <h3 className="font-semibold text-gray-700 mb-3">AQI Trend Comparison</h3>
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={mergedData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#6b7280" />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 5]} stroke="#6b7280" />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="aqiA" name={locationNameA} stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="aqiB" name={locationNameB} stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Temperature Trend */}
          <div>
            <h3 className="font-semibold text-gray-700 mb-3">Temperature Trend (°C)</h3>
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={mergedData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#6b7280" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#6b7280" />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}°C`]} />
                  <Legend />
                  <Line type="monotone" dataKey="tempA" name={locationNameA} stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="tempB" name={locationNameB} stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* PM2.5 Bar Chart */}
          <div>
            <h3 className="font-semibold text-gray-700 mb-3">PM2.5 Daily Averages (µg/m³)</h3>
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={mergedData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#6b7280" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#6b7280" />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)} µg/m³`]} />
                  <Legend />
                  <Bar dataKey="pm25A" name={locationNameA} fill="#3b82f6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="pm25B" name={locationNameB} fill="#10b981" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm text-gray-500">
        <p>This report was generated automatically. Data accuracy depends on source availability.</p>
        <p className="mt-1">© {new Date().getFullYear()} AQI & Weather Comparison Tool</p>
      </div>
    </div>
  );
});

PrintableReport.displayName = 'PrintableReport';
