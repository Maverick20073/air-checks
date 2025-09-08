import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { Calendar, TrendingDown, TrendingUp, BarChart3, Download } from "lucide-react";
import { LocationData } from "@/data/locations";

const HistoricalChart = ({ locationData }: { locationData?: LocationData | null }) => {
  const [timeRange, setTimeRange] = useState("24h");
  const [selectedMetric, setSelectedMetric] = useState("AQI");

  const timeRanges = ["1h", "24h", "7d", "30d", "90d"];
  const metrics = ["AQI", "PM2.5", "PM10", "CO₂", "Ozone"];

  // Sample historical data
  const data24h = [
    { time: "00:00", AQI: 95, PM25: 45, PM10: 78, CO2: 420, Ozone: 85 },
    { time: "04:00", AQI: 102, PM25: 52, PM10: 82, CO2: 435, Ozone: 92 },
    { time: "08:00", AQI: 118, PM25: 68, PM10: 95, CO2: 468, Ozone: 100 },
    { time: "12:00", AQI: 125, PM25: 72, PM10: 99, CO2: 485, Ozone: 105 },
    { time: "16:00", AQI: 113, PM25: 65, PM10: 88, CO2: 452, Ozone: 98 },
    { time: "20:00", AQI: 108, PM25: 58, PM10: 85, CO2: 438, Ozone: 95 },
  ];

  const getMetricColor = (metric: string) => {
    const colors = {
      AQI: "#8b5cf6",
      PM25: "#ef4444", 
      PM10: "#f97316",
      CO2: "#10b981",
      Ozone: "#3b82f6"
    };
    return colors[metric as keyof typeof colors] || "#8b5cf6";
  };

  const getMetricKey = (metric: string) => {
    const keys = {
      AQI: "AQI",
      "PM2.5": "PM25",
      PM10: "PM10", 
      "CO₂": "CO2",
      Ozone: "Ozone"
    };
    return keys[metric as keyof typeof keys] || "AQI";
  };

  const getTrendAnalysis = () => {
    const current = data24h[data24h.length - 1][getMetricKey(selectedMetric)];
    const previous = data24h[0][getMetricKey(selectedMetric)];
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

  return (
    <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Historical Data & Trends</h3>
            <div className={`flex items-center gap-1 ${trend.color}`}>
              {trend.icon}
              <span className="text-sm font-medium">{trend.change}%</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" size="sm">
              <Calendar className="w-4 h-4 mr-2" />
              Custom Range
            </Button>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Time Range</label>
            <div className="flex gap-1">
              {timeRanges.map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                  className="text-xs"
                >
                  {range}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Metric</label>
            <div className="flex gap-1">
              {metrics.map((metric) => (
                <Button
                  key={metric}
                  variant={selectedMetric === metric ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedMetric(metric)}
                  className="text-xs"
                >
                  {metric}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data24h}>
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
                dataKey={getMetricKey(selectedMetric)}
                stroke={getMetricColor(selectedMetric)}
                strokeWidth={2}
                fill="url(#colorGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-card/30 rounded-lg">
            <div className="text-xs text-muted-foreground">24h Average</div>
            <div className="text-lg font-bold text-foreground">108</div>
          </div>
          <div className="text-center p-3 bg-card/30 rounded-lg">
            <div className="text-xs text-muted-foreground">24h Peak</div>
            <div className="text-lg font-bold text-destructive">125</div>
          </div>
          <div className="text-center p-3 bg-card/30 rounded-lg">
            <div className="text-xs text-muted-foreground">24h Low</div>
            <div className="text-lg font-bold text-aqi-good">95</div>
          </div>
          <div className="text-center p-3 bg-card/30 rounded-lg">
            <div className="text-xs text-muted-foreground">Trend</div>
            <div className={`text-lg font-bold ${trend.color}`}>
              {trend.isIncreasing ? "↗" : "↘"} {trend.change}%
            </div>
          </div>
        </div>

        {/* Health Impact Analysis */}
        <div className="p-4 bg-muted/30 rounded-lg border border-border/30">
          <h4 className="font-medium text-sm mb-2 text-foreground">Health Impact Analysis</h4>
          <p className="text-xs text-muted-foreground">
            Based on current trends, air quality is showing moderate improvement over the last 6 hours. 
            Sensitive individuals should continue to limit prolonged outdoor activities.
          </p>
        </div>
      </div>
    </Card>
  );
};

export default HistoricalChart;