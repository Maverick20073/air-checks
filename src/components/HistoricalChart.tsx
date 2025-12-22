import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { TrendingDown, TrendingUp, BarChart3, Loader2 } from "lucide-react";

interface HistoricalChartProps {
  city?: string;
  lat?: number;
  lon?: number;
}

const HistoricalChart = ({ city = "London", lat, lon }: HistoricalChartProps) => {
  const [timeRange, setTimeRange] = useState("7d");
  const [selectedMetric, setSelectedMetric] = useState("temperature");
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);
  const { toast } = useToast();

  const timeRanges = ["7d", "14d"];
  const metrics = [
    { key: "temperature", label: "Temperature" },
    { key: "humidity", label: "Humidity" },
    { key: "aqi", label: "AQI" },
    { key: "pm25", label: "PM2.5" },
    { key: "pm10", label: "PM10" },
  ];

  useEffect(() => {
    fetchHistoricalData();
  }, [city, lat, lon, timeRange]);

  const fetchHistoricalData = async () => {
    // Skip if no coordinates provided
    if (typeof lat !== 'number' || typeof lon !== 'number') {
      setChartData([]);
      return;
    }

    setLoading(true);
    try {
      const days = timeRange === "7d" ? 7 : 14;
      // ALWAYS use lat/lon for API calls, never city names
      const { data, error } = await supabase.functions.invoke('weather-history', {
        body: { lat, lon, days }
      });

      if (error) throw error;

      // Transform the data for the chart
      const transformedData = data.historical.map((item: any, index: number) => {
        const date = new Date(item.date);
        return {
          time: `${date.getMonth() + 1}/${date.getDate()}`,
          temperature: item.weather?.temp || 0,
          humidity: item.weather?.humidity || 0,
          aqi: item.aqi || 0,
          pm25: item.components?.pm2_5 || 0,
          pm10: item.components?.pm10 || 0,
        };
      });

      setChartData(transformedData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch historical data",
        variant: "destructive",
      });
      // Set some fallback data
      setChartData([]);
    } finally {
      setLoading(false);
    }
  };

  const getMetricColor = (metric: string) => {
    const colors: Record<string, string> = {
      temperature: "hsl(var(--primary))",
      humidity: "hsl(var(--chart-2))",
      aqi: "hsl(var(--chart-3))",
      pm25: "hsl(var(--chart-4))",
      pm10: "hsl(var(--chart-5))",
    };
    return colors[metric] || "hsl(var(--primary))";
  };

  const getTrendAnalysis = () => {
    if (chartData.length < 2) {
      return { change: 0, isIncreasing: false, icon: null, color: "text-muted-foreground" };
    }

    const current = chartData[chartData.length - 1][selectedMetric];
    const previous = chartData[0][selectedMetric];
    
    if (!current || !previous) {
      return { change: 0, isIncreasing: false, icon: null, color: "text-muted-foreground" };
    }

    const change = ((current - previous) / previous * 100).toFixed(1);
    const isIncreasing = current > previous;

    return {
      change: Math.abs(parseFloat(change)),
      isIncreasing,
      icon: isIncreasing ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />,
      color: isIncreasing ? "text-destructive" : "text-aqi-good"
    };
  };

  const trend = getTrendAnalysis();

  const getStats = () => {
    if (chartData.length === 0) {
      return { average: 0, peak: 0, low: 0 };
    }

    const values = chartData.map(d => d[selectedMetric]).filter(v => v !== undefined && v !== null);
    
    if (values.length === 0) {
      return { average: 0, peak: 0, low: 0 };
    }

    return {
      average: (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1),
      peak: Math.max(...values).toFixed(1),
      low: Math.min(...values).toFixed(1),
    };
  };

  const stats = getStats();

  return (
    <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Historical Data & Trends</h3>
            {trend.icon && (
              <div className={`flex items-center gap-1 ${trend.color}`}>
                {trend.icon}
                <span className="text-sm font-medium">{trend.change}%</span>
              </div>
            )}
          </div>
          
          {city && (
            <div className="text-sm text-muted-foreground">
              Showing data for: <span className="font-semibold">{city}</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Time Range</label>
            <div className="flex gap-1 flex-wrap">
              {timeRanges.map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                  className="text-xs"
                  disabled={loading}
                >
                  {range}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Metric</label>
            <div className="flex gap-1 flex-wrap">
              {metrics.map((metric) => (
                <Button
                  key={metric.key}
                  variant={selectedMetric === metric.key ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedMetric(metric.key)}
                  className="text-xs"
                  disabled={loading}
                >
                  {metric.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="h-64 w-full">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No historical data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={getMetricColor(selectedMetric)} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={getMetricColor(selectedMetric)} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="time" 
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  tickLine={{ stroke: "hsl(var(--border))" }}
                />
                <YAxis 
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  tickLine={{ stroke: "hsl(var(--border))" }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "0.5rem",
                    color: "hsl(var(--foreground))"
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={selectedMetric}
                  stroke={getMetricColor(selectedMetric)}
                  strokeWidth={2}
                  fill="url(#colorGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Statistics */}
        {!loading && chartData.length > 0 && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-card/30 rounded-lg">
                <div className="text-xs text-muted-foreground">Average</div>
                <div className="text-lg font-bold text-foreground">{stats.average}</div>
              </div>
              <div className="text-center p-3 bg-card/30 rounded-lg">
                <div className="text-xs text-muted-foreground">Peak</div>
                <div className="text-lg font-bold text-destructive">{stats.peak}</div>
              </div>
              <div className="text-center p-3 bg-card/30 rounded-lg">
                <div className="text-xs text-muted-foreground">Low</div>
                <div className="text-lg font-bold text-aqi-good">{stats.low}</div>
              </div>
              <div className="text-center p-3 bg-card/30 rounded-lg">
                <div className="text-xs text-muted-foreground">Trend</div>
                <div className={`text-lg font-bold ${trend.color}`}>
                  {trend.isIncreasing ? "↗" : "↘"} {trend.change}%
                </div>
              </div>
            </div>

            {/* Analysis */}
            <div className="p-4 bg-muted/30 rounded-lg border border-border/30">
              <h4 className="font-medium text-sm mb-2 text-foreground">Trend Analysis</h4>
              <p className="text-xs text-muted-foreground">
                {selectedMetric === "temperature" && "Temperature trends show variations over the selected period."}
                {selectedMetric === "humidity" && "Humidity levels fluctuate based on weather patterns."}
                {selectedMetric === "aqi" && "Air quality index indicates pollution levels. Lower values are better."}
                {selectedMetric === "pm25" && "PM2.5 particles are fine particulate matter that can affect health."}
                {selectedMetric === "pm10" && "PM10 particles are larger particulates that can impact air quality."}
              </p>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};

export default HistoricalChart;