import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Settings, Activity, User, LogOut } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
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
    <header className="w-full bg-card px-4 py-3 shadow-lg sticky top-0 z-50">
      <nav className="container mx-auto flex justify-between items-center">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-gradient-primary" />
            <span className="text-lg font-bold text-foreground">AirCheckNow</span>
          </Link>
          
          <div className="hidden md:flex gap-6">
            <NavLink 
              to="/" 
              end
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink 
              to="/about" 
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              About
            </NavLink>
            <NavLink 
              to="/ai" 
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              AI Assistant
            </NavLink>
            <NavLink 
              to="/voice-assistant" 
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Voice Assistant
            </NavLink>
            <NavLink 
              to="/contact" 
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Contact
            </NavLink>
          </div>
        </div>

        {/* Tab Navigation (only show on home page) */}
        {location.pathname === "/" && (
          <div className="hidden lg:flex items-center gap-1">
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

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="hidden md:flex" asChild>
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
      </nav>
    </header>
  );
};

export default Header;