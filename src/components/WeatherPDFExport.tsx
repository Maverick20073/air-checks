import React, { useRef, useState, useEffect } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Download, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";

interface WeatherPDFExportProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CityWeatherData {
  country: string;
  city: string;
  temp: number;
  humidity: number;
  wind: number;
  aqi: number;
  label: string;
}

// Cities to fetch data for
const citiesToFetch = [
  { city: "Delhi", country: "India" },
  { city: "Mumbai", country: "India" },
  { city: "New York", country: "USA" },
  { city: "Los Angeles", country: "USA" },
  { city: "London", country: "UK" },
  { city: "Tokyo", country: "Japan" },
  { city: "Sydney", country: "Australia" },
  { city: "Paris", country: "France" },
];

const getAQIColor = (aqi: number): string => {
  if (aqi <= 50) return "#22c55e";
  if (aqi <= 100) return "#eab308";
  if (aqi <= 150) return "#f97316";
  if (aqi <= 200) return "#ef4444";
  return "#7c3aed";
};

const getAQILabel = (aqi: number): string => {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive";
  if (aqi <= 200) return "Unhealthy";
  return "Very Unhealthy";
};

export default function WeatherPDFExport({ isOpen, onClose }: WeatherPDFExportProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [weatherData, setWeatherData] = useState<CityWeatherData[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchWeatherData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const results: CityWeatherData[] = [];
      
      // Fetch data for all cities in parallel
      const promises = citiesToFetch.map(async ({ city, country }) => {
        try {
          const { data, error } = await supabase.functions.invoke('get-aqi', {
            body: { city }
          });
          
          if (error) {
            console.error(`Error fetching data for ${city}:`, error);
            return null;
          }
          
          return {
            country,
            city,
            temp: data?.weather?.temp ? Math.round(data.weather.temp) : 0,
            humidity: data?.weather?.humidity || 0,
            wind: data?.weather?.wind_speed ? Math.round(data.weather.wind_speed * 3.6) : 0, // Convert m/s to km/h
            aqi: typeof data?.aqi === 'number' ? data.aqi : 0,
            label: `${city}, ${country}`
          };
        } catch (err) {
          console.error(`Error fetching data for ${city}:`, err);
          return null;
        }
      });
      
      const responses = await Promise.all(promises);
      
      responses.forEach(data => {
        if (data) {
          results.push(data);
        }
      });
      
      setWeatherData(results);
    } catch (err) {
      console.error('Error fetching weather data:', err);
      setError('Failed to fetch weather data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && weatherData.length === 0) {
      fetchWeatherData();
    }
  }, [isOpen]);

  const exportPDF = async () => {
    if (!reportRef.current) return;
    
    setIsExporting(true);
    try {
      const element = reportRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      // Handle multi-page if content is too long
      const pageHeight = pdf.internal.pageSize.getHeight();
      let position = 0;
      
      if (pdfHeight <= pageHeight) {
        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      } else {
        let remainingHeight = pdfHeight;
        while (remainingHeight > 0) {
          pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
          remainingHeight -= pageHeight;
          position -= pageHeight;
          if (remainingHeight > 0) {
            pdf.addPage();
          }
        }
      }
      
      pdf.save("global_weather_aqi_report.pdf");
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (!reportRef.current) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Global Weather & AQI Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #333; padding: 10px; text-align: center; }
            th { background: #f0f0f0; }
            h1, h2 { text-align: center; }
            .header { text-align: center; margin-bottom: 20px; }
            @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          ${reportRef.current.innerHTML}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Global Weather & AQI Report</span>
            <div className="flex gap-2">
              <Button
                onClick={fetchWeatherData}
                variant="outline"
                size="sm"
                disabled={isLoading || isExporting}
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                onClick={handlePrint}
                variant="outline"
                size="sm"
                disabled={isExporting || isLoading || weatherData.length === 0}
              >
                Print
              </Button>
              <Button
                onClick={exportPDF}
                size="sm"
                disabled={isExporting || isLoading || weatherData.length === 0}
                className="gap-2"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Export PDF
                  </>
                )}
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Fetching real-time weather data...</p>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-destructive mb-4">{error}</p>
            <Button onClick={fetchWeatherData} variant="outline">
              Try Again
            </Button>
          </div>
        )}

        {/* Report Content - Print Optimized */}
        {!isLoading && !error && weatherData.length > 0 && (
        <div
          ref={reportRef}
          className="bg-white text-black p-6"
          style={{ width: "100%", minWidth: "700px" }}
        >
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              🌍 Global Weather & AQI Monitoring Report
            </h1>
            <p className="text-gray-600">
              Generated on: {new Date().toLocaleString()}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              AirCheckNow - Real-time Environmental Monitoring
            </p>
          </div>

          {/* Chart */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Temperature & AQI by City
            </h2>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={weatherData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fill: "#374151", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#374151", fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "#fff", 
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px"
                    }} 
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="temp"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Temperature (°C)"
                    dot={{ fill: "#3b82f6", r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="aqi"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="AQI"
                    dot={{ fill: "#10b981", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Data Table */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              City Weather Data
            </h2>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-3 text-left font-semibold">
                    Country
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left font-semibold">
                    City
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-center font-semibold">
                    Temp (°C)
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-center font-semibold">
                    Humidity (%)
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-center font-semibold">
                    Wind (km/h)
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-center font-semibold">
                    AQI
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-center font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {weatherData.map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="border border-gray-300 px-4 py-3 font-medium">
                      {row.country}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      {row.city}
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-center">
                      {row.humidity}%
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-center">
                      {row.wind} km/h
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-center">
                      <span
                        className="inline-block px-2 py-1 rounded font-semibold text-white"
                        style={{ backgroundColor: getAQIColor(row.aqi) }}
                      >
                        {row.aqi}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-center">
                      {getAQILabel(row.aqi)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">
              Summary Statistics
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">
                  {Math.round(weatherData.reduce((a, b) => a + b.temp, 0) / weatherData.length)}°C
                </p>
                <p className="text-sm text-gray-600">Avg Temperature</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">
                  {Math.round(weatherData.reduce((a, b) => a + b.aqi, 0) / weatherData.length)}
                </p>
                <p className="text-sm text-gray-600">Avg AQI</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">
                  {Math.round(weatherData.reduce((a, b) => a + b.humidity, 0) / weatherData.length)}%
                </p>
                <p className="text-sm text-gray-600">Avg Humidity</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">
                  {Math.round(weatherData.reduce((a, b) => a + b.wind, 0) / weatherData.length)} km/h
                </p>
                <p className="text-sm text-gray-600">Avg Wind Speed</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-sm text-gray-500 border-t pt-4">
            <p>
              © {new Date().getFullYear()} AirCheckNow - Weather Monitoring System
            </p>
            <p className="mt-1">
              This report is generated for informational purposes. Data sources: Global Environmental Monitoring Networks.
            </p>
          </div>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
