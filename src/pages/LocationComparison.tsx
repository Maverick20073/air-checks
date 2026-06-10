import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, RefreshCw, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LocationSelector } from '@/components/comparison/LocationSelector';
import { ComparisonTable } from '@/components/comparison/ComparisonTable';
import { ComparisonCharts } from '@/components/comparison/ComparisonCharts';
import { InsightsSummary } from '@/components/comparison/InsightsSummary';
import { ExportButton } from '@/components/comparison/ExportButton';
import { PrintableReport } from '@/components/comparison/PrintableReport';
import { useLocationComparison, formatLocationDisplay } from '@/hooks/useLocationComparison';
import { toast } from 'sonner';

const LocationComparison = () => {
  const exportRef = useRef<HTMLDivElement>(null);
  const printableRef = useRef<HTMLDivElement>(null);
  const {
    locationA,
    locationB,
    setLocationA,
    setLocationB,
    comparisonA,
    comparisonB,
    historicalA,
    historicalB,
    isLoadingLive,
    isLoadingHistory,
    error,
    timeRange,
    debouncedSearch,
    compareLocations,
    fetchHistoricalComparison,
    getInsights,
    getHistoricalInsights,
  } = useLocationComparison();

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleCompare = async () => {
    await compareLocations();
    if (locationA && locationB) {
      await fetchHistoricalComparison(parseInt(timeRange));
    }
  };

  const handleSwapLocations = () => {
    const tempA = locationA;
    setLocationA(locationB);
    setLocationB(tempA);
  };

  const canCompare = locationA && locationB;
  const hasComparisonData = comparisonA && comparisonB;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 flex h-14 sm:h-16 items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <Link to="/home">
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9 shrink-0">
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold truncate">Location Comparison</h1>
              <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">Compare AQI & weather between two locations</p>
            </div>
          </div>
          {hasComparisonData && (
            <ExportButton
              targetRef={exportRef}
              printableRef={printableRef}
              locationA={locationA ? formatLocationDisplay(locationA) : undefined}
              locationB={locationB ? formatLocationDisplay(locationB) : undefined}
            />
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Location Selectors */}
        <div className="bg-card rounded-xl border border-border p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-3 sm:gap-4 items-end">
            <LocationSelector
              label="Location A"
              selectedLocation={locationA}
              onSelect={setLocationA}
              onSearch={debouncedSearch}
              colorClass="border-blue-500"
            />

            <div className="flex justify-center">
              <Button
                variant="outline"
                size="icon"
                onClick={handleSwapLocations}
                disabled={!locationA || !locationB}
                className="mt-6"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </Button>
            </div>

            <LocationSelector
              label="Location B"
              selectedLocation={locationB}
              onSelect={setLocationB}
              onSearch={debouncedSearch}
              colorClass="border-emerald-500"
            />
          </div>

          <div className="mt-6 flex justify-center">
            <Button
              onClick={handleCompare}
              disabled={!canCompare || isLoadingLive}
              size="lg"
              className="min-w-[200px]"
            >
              {isLoadingLive ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Comparing...
                </>
              ) : (
                <>
                  <ArrowLeftRight className="h-4 w-4 mr-2" />
                  Compare Locations
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Visible content wrapper */}
        <div ref={exportRef} className="space-y-6 bg-background p-4 rounded-xl">
          {/* Comparison Table */}
          <ComparisonTable
            dataA={comparisonA}
            dataB={comparisonB}
            isLoading={isLoadingLive}
          />

          {/* Insights Summary */}
          {hasComparisonData && (
            <InsightsSummary
              liveInsights={getInsights()}
              historicalInsights={getHistoricalInsights()}
            />
          )}

          {/* Historical Charts */}
          <ComparisonCharts
            historicalA={historicalA}
            historicalB={historicalB}
            isLoading={isLoadingHistory}
            timeRange={timeRange}
            onTimeRangeChange={fetchHistoricalComparison}
          />
        </div>

        {/* Hidden printable report for high-quality export */}
        {hasComparisonData && (
          <div className="fixed left-[-9999px] top-0">
            <PrintableReport
              ref={printableRef}
              dataA={comparisonA}
              dataB={comparisonB}
              historicalA={historicalA}
              historicalB={historicalB}
              liveInsights={getInsights()}
              historicalInsights={getHistoricalInsights()}
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default LocationComparison;
