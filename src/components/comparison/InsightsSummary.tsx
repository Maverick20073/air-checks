import React from 'react';
import { Lightbulb, TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InsightsSummaryProps {
  liveInsights: string[];
  historicalInsights: string[];
}

export const InsightsSummary: React.FC<InsightsSummaryProps> = ({
  liveInsights,
  historicalInsights,
}) => {
  const allInsights = [...liveInsights, ...historicalInsights];

  if (allInsights.length === 0) {
    return null;
  }

  const getInsightIcon = (insight: string) => {
    if (insight.includes('better') || insight.includes('improving')) {
      return <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />;
    }
    if (insight.includes('worsening') || insight.includes('elevated') || insight.includes('high')) {
      return <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />;
    }
    if (insight.includes('warmer') || insight.includes('difference')) {
      return <TrendingUp className="h-4 w-4 text-blue-500 flex-shrink-0" />;
    }
    return <Lightbulb className="h-4 w-4 text-primary flex-shrink-0" />;
  };

  const getInsightStyle = (insight: string) => {
    if (insight.includes('better') || insight.includes('improving')) {
      return 'bg-green-500/10 border-green-500/20';
    }
    if (insight.includes('worsening') || insight.includes('elevated') || insight.includes('high')) {
      return 'bg-amber-500/10 border-amber-500/20';
    }
    return 'bg-primary/10 border-primary/20';
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/50 flex items-center gap-2">
        <Lightbulb className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Comparison Insights</h3>
      </div>
      <div className="p-4 space-y-3">
        {allInsights.map((insight, index) => (
          <div
            key={index}
            className={cn(
              "flex items-start gap-3 p-3 rounded-lg border",
              getInsightStyle(insight)
            )}
          >
            {getInsightIcon(insight)}
            <p className="text-sm leading-relaxed">{insight}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
