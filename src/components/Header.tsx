import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Settings, Activity } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

interface HeaderProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

const Header = ({ activeTab, onTabChange }: HeaderProps) => {
  const location = useLocation();

  const handleTabClick = (tab: string) => {
    onTabChange?.(tab);
  };

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-50">
      <div className="container flex items-center justify-between py-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-primary">
            <Activity className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              AirCheckNow
            </h1>
            <p className="text-xs text-muted-foreground">Air Quality Monitoring</p>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="hidden lg:flex items-center gap-4">
          <button 
            onClick={() => handleTabClick('overview')}
            className={`text-sm font-medium transition-colors px-3 py-2 rounded-md ${
              activeTab === 'overview' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:text-primary hover:bg-accent'
            }`}
          >
            Overview
          </button>
          <button 
            onClick={() => handleTabClick('globe3d')}
            className={`text-sm font-medium transition-colors px-3 py-2 rounded-md ${
              activeTab === 'globe3d' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:text-primary hover:bg-accent'
            }`}
          >
            3D Globe
          </button>
          <button 
            onClick={() => handleTabClick('historical')}
            className={`text-sm font-medium transition-colors px-3 py-2 rounded-md ${
              activeTab === 'historical' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:text-primary hover:bg-accent'
            }`}
          >
            Historical Data
          </button>
          <button 
            onClick={() => handleTabClick('alerts')}
            className={`text-sm font-medium transition-colors px-3 py-2 rounded-md ${
              activeTab === 'alerts' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:text-primary hover:bg-accent'
            }`}
          >
            Alerts
          </button>
          <button 
            onClick={() => handleTabClick('health')}
            className={`text-sm font-medium transition-colors px-3 py-2 rounded-md ${
              activeTab === 'health' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:text-primary hover:bg-accent'
            }`}
          >
            Health Guide
          </button>
          <button 
            onClick={() => handleTabClick('chatbot')}
            className={`text-sm font-medium transition-colors px-3 py-2 rounded-md ${
              activeTab === 'chatbot' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:text-primary hover:bg-accent'
            }`}
          >
            AI Assistant
          </button>
        </nav>

        {/* Mobile Menu Button & Settings */}
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/settings">
              <Settings className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;