import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Settings, Activity, User, LogOut } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

const Header = ({ activeTab, onTabChange }: HeaderProps = {}) => {
  const location = useLocation();
  const { user, profile, signOut } = useAuth();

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
        <nav className="hidden lg:flex items-center gap-2">
          {/* Page Navigation */}
          <div className="flex items-center gap-1 mr-4 border-r border-border pr-4">
            <Button variant={location.pathname === "/" ? "default" : "ghost"} size="sm" asChild>
              <Link to="/">Home</Link>
            </Button>
            <Button variant={location.pathname === "/about" ? "default" : "ghost"} size="sm" asChild>
              <Link to="/about">About</Link>
            </Button>
            <Button variant={location.pathname === "/alerts" ? "default" : "outline"} size="sm" asChild>
              <Link to="/alerts">
                <Bell className="w-4 h-4 mr-1" />
                Alerts
                <Badge variant="secondary" className="ml-2 bg-live text-background text-xs">3</Badge>
              </Link>
            </Button>
          </div>

          {/* Tab Navigation (only show on home page) */}
          {location.pathname === "/" && (
            <div className="flex items-center gap-1">
              <button 
                onClick={() => handleTabClick('overview')}
                className={`text-xs font-medium transition-colors px-2 py-1.5 rounded-md ${
                  activeTab === 'overview' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:text-primary hover:bg-accent'
                }`}
              >
                Overview
              </button>
              <button 
                onClick={() => handleTabClick('globe3d')}
                className={`text-xs font-medium transition-colors px-2 py-1.5 rounded-md ${
                  activeTab === 'globe3d' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:text-primary hover:bg-accent'
                }`}
              >
                3D Globe
              </button>
              <button 
                onClick={() => handleTabClick('historical')}
                className={`text-xs font-medium transition-colors px-2 py-1.5 rounded-md ${
                  activeTab === 'historical' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:text-primary hover:bg-accent'
                }`}
              >
                Historical
              </button>
              <button 
                onClick={() => handleTabClick('alerts')}
                className={`text-xs font-medium transition-colors px-2 py-1.5 rounded-md ${
                  activeTab === 'alerts' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:text-primary hover:bg-accent'
                }`}
              >
                Alerts
              </button>
              <button 
                onClick={() => handleTabClick('health')}
                className={`text-xs font-medium transition-colors px-2 py-1.5 rounded-md ${
                  activeTab === 'health' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:text-primary hover:bg-accent'
                }`}
              >
                Health
              </button>
              <button 
                onClick={() => handleTabClick('chatbot')}
                className={`text-xs font-medium transition-colors px-2 py-1.5 rounded-md ${
                  activeTab === 'chatbot' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:text-primary hover:bg-accent'
                }`}
              >
                AI Chat
              </button>
            </div>
          )}
        </nav>

        {/* Settings & Auth */}
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/settings">
              <Settings className="w-4 h-4" />
            </Link>
          </Button>
          
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <User className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-2 py-1.5 text-sm font-medium">
                  {profile?.full_name || user.email}
                </div>
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="default" size="sm" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;