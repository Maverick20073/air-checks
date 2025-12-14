import React from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Button } from '@/components/ui/button';
import { HistoricalData, formatLocationDisplay } from '@/hooks/useLocationComparison';
import { TrendingUp, Loader2 } from 'lucide-react';

interface ComparisonChartsProps {
  historicalA: HistoricalData | null;
  historicalB: HistoricalData | null;
  isLoading: boolean;
  timeRange: '7' | '30' | '90';
  onTimeRangeChange: (days: number) => void;
}

export const ComparisonCharts: React.FC<ComparisonChartsProps> = ({
  historicalA,
  historicalB,
  isLoading,
  timeRange,
  onTimeRangeChange,
}) => {
  const timeRanges = [
    { label: '7 Days', value: 7 },
    { label: '30 Days', value: 30 },
    { label: '90 Days', value: 90 },
  ];

  // Get canonical location display names from stored location objects
  const locationNameA = historicalA ? formatLocationDisplay(historicalA.location) : 'Location A';
  const locationNameB = historicalB ? formatLocationDisplay(historicalB.location) : 'Location B';

  // Merge data for charts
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

  if (!historicalA && !historicalB && !isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-8 text-center">
        <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">
          Compare locations to view historical trend charts
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/50 flex items-center justify-between flex-wrap gap-4">
        <h3 className="text-lg font-semibold">Historical Trends</h3>
        <div className="flex gap-2">
          {timeRanges.map((range) => (
            <Button
              key={range.value}
              variant={timeRange === range.value.toString() ? 'default' : 'outline'}
              size="sm"
              onClick={() => onTimeRangeChange(range.value)}
              disabled={isLoading}
            >
              {range.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="p-16 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : mergedData.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground">
          No historical data available for the selected time range
        </div>
      ) : (
        <div className="p-4 space-y-8">
          {/* AQI Trend Chart */}
          <div>
            <h4 className="text-sm font-medium mb-4 text-muted-foreground">AQI Trend Comparison</h4>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={mergedData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  domain={[0, 5]}
                  className="text-muted-foreground"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="aqiA"
                  name={locationNameA}
                  stroke="hsl(217, 91%, 60%)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="aqiB"
                  name={locationNameB}
                  stroke="hsl(160, 84%, 39%)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Temperature Trend Chart */}
          <div>
            <h4 className="text-sm font-medium mb-4 text-muted-foreground">Temperature Trend (°C)</h4>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={mergedData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                  formatter={(value: number) => [`${value.toFixed(1)}°C`]}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="tempA"
                  name={locationNameA}
                  stroke="hsl(217, 91%, 60%)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="tempB"
                  name={locationNameB}
                  stroke="hsl(160, 84%, 39%)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* PM2.5 Bar Chart */}
          <div>
            <h4 className="text-sm font-medium mb-4 text-muted-foreground">PM2.5 Daily Averages (µg/m³)</h4>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={mergedData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  className="text-muted-foreground"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                  formatter={(value: number) => [`${value.toFixed(1)} µg/m³`]}
                />
                <Legend />
                <Bar
                  dataKey="pm25A"
                  name={locationNameA}
                  fill="hsl(217, 91%, 60%)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="pm25B"
                  name={locationNameB}
                  fill="hsl(160, 84%, 39%)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
