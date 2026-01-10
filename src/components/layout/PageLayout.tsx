import { ReactNode } from "react";
import Header from "@/components/Header";

interface PageLayoutProps {
  children: ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  showFooter?: boolean;
  fullWidth?: boolean;
  className?: string;
}

const PageLayout = ({ 
  children, 
  activeTab, 
  onTabChange, 
  showFooter = true,
  fullWidth = false,
  className = ""
}: PageLayoutProps) => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header activeTab={activeTab} onTabChange={onTabChange} />
      
      <main className={`flex-1 ${className}`}>
        <div className={fullWidth ? "w-full" : "container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8"}>
          {children}
        </div>
      </main>

      {showFooter && (
        <footer className="shrink-0 border-t border-border bg-background/95 backdrop-blur-sm py-4 px-4">
          <div className="container mx-auto text-center text-muted-foreground">
            <p className="text-xs sm:text-sm">
              © 2024 AirCheckNow. Real-time air quality monitoring for a healthier world.
            </p>
          </div>
        </footer>
      )}
    </div>
  );
};

export default PageLayout;
