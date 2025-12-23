import { Button } from "@/components/ui/button";
import { Bell, Settings, Activity, User, LogOut, Menu, X, Moon, Sun, MoreVertical, FileDown, Printer } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import WeatherPDFExport from "@/components/WeatherPDFExport";

interface HeaderProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

const Header = ({ activeTab, onTabChange }: HeaderProps = {}) => {
  const location = useLocation();
  const { user, profile, signOut } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showPDFExport, setShowPDFExport] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const handleTabClick = (tab: string) => {
    onTabChange?.(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="w-full bg-card px-4 py-3 shadow-lg sticky top-0 z-50">
      <nav className="container mx-auto flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-gradient-primary" />
            <span className="text-lg font-bold text-foreground">AirCheckNow</span>
          </Link>
          
          <div className="hidden lg:flex gap-6">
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
              to="/contact"
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Contact
            </NavLink>
            <NavLink 
              to="/forecast"
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Forecast
            </NavLink>
            <NavLink 
              to="/dashboard"
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Dashboard
            </NavLink>
            <NavLink 
              to="/map"
              className={({ isActive }) => 
                `font-semibold transition-smooth hover:text-primary ${
                  isActive ? 'text-primary' : 'text-foreground'
                }`
              }
            >
              Map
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
          {/* Mobile Menu */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[80vw] sm:w-[350px]">
              <div className="flex flex-col gap-4 mt-8">
                <NavLink 
                  to="/" 
                  end
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => 
                    `font-semibold text-lg transition-smooth hover:text-primary py-2 ${
                      isActive ? 'text-primary' : 'text-foreground'
                    }`
                  }
                >
                  Home
                </NavLink>
                <NavLink 
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => 
                    `font-semibold text-lg transition-smooth hover:text-primary py-2 ${
                      isActive ? 'text-primary' : 'text-foreground'
                    }`
                  }
                >
                  About
                </NavLink>
                <NavLink 
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => 
                    `font-semibold text-lg transition-smooth hover:text-primary py-2 ${
                      isActive ? 'text-primary' : 'text-foreground'
                    }`
                  }
                >
                  Contact
                </NavLink>
                <NavLink 
                  to="/forecast"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => 
                    `font-semibold text-lg transition-smooth hover:text-primary py-2 ${
                      isActive ? 'text-primary' : 'text-foreground'
                    }`
                  }
                >
                  Forecast
                </NavLink>
                <NavLink 
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => 
                    `font-semibold text-lg transition-smooth hover:text-primary py-2 ${
                      isActive ? 'text-primary' : 'text-foreground'
                    }`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink 
                  to="/map"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => 
                    `font-semibold text-lg transition-smooth hover:text-primary py-2 ${
                      isActive ? 'text-primary' : 'text-foreground'
                    }`
                  }
                >
                  Map
                </NavLink>
                
                {location.pathname === "/" && (
                  <div className="border-t pt-4 mt-4">
                    <p className="text-sm font-medium text-muted-foreground mb-3">Sections</p>
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={() => handleTabClick('overview')}
                        className={`text-left font-medium transition-colors px-3 py-2 rounded-md ${
                          activeTab === 'overview' 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:text-primary hover:bg-accent'
                        }`}
                      >
                        Overview
                      </button>
                      <button
                        onClick={() => handleTabClick('historical')}
                        className={`text-left font-medium transition-colors px-3 py-2 rounded-md ${
                          activeTab === 'historical' 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:text-primary hover:bg-accent'
                        }`}
                      >
                        Historical
                      </button>
                      <button 
                        onClick={() => handleTabClick('alerts')}
                        className={`text-left font-medium transition-colors px-3 py-2 rounded-md ${
                          activeTab === 'alerts' 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:text-primary hover:bg-accent'
                        }`}
                      >
                        Alerts
                      </button>
                      <button 
                        onClick={() => handleTabClick('health')}
                        className={`text-left font-medium transition-colors px-3 py-2 rounded-md ${
                          activeTab === 'health' 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:text-primary hover:bg-accent'
                        }`}
                      >
                        Health
                      </button>
                      <button 
                        onClick={() => handleTabClick('chatbot')}
                        className={`text-left font-medium transition-colors px-3 py-2 rounded-md ${
                          activeTab === 'chatbot' 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:text-primary hover:bg-accent'
                        }`}
                      >
                        AI Chat
                      </button>
                    </div>
                  </div>
                )}
                
                <div className="border-t pt-4 mt-4">
                  <p className="text-sm font-medium text-muted-foreground mb-3">Export & Print</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mb-2"
                    onClick={() => { setShowPDFExport(true); setMobileMenuOpen(false); }}
                  >
                    <FileDown className="h-4 w-4 mr-2" />
                    Export PDF Report
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mb-2"
                    onClick={() => window.print()}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Print Page
                  </Button>
                </div>

                <div className="border-t pt-4 mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mb-2"
                    onClick={toggleTheme}
                  >
                    {mounted ? (
                      resolvedTheme === 'dark' ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />
                    ) : (
                      <Moon className="h-4 w-4 mr-2" />
                    )}
                    {mounted ? (resolvedTheme === 'dark' ? 'Light Mode' : 'Dark Mode') : 'Dark Mode'}
                  </Button>
                  
                  {user ? (
                    <>
                      <p className="text-sm font-medium mb-2">{profile?.full_name || user.email}</p>
                      <Button variant="outline" size="sm" className="w-full mb-2" asChild>
                        <Link to="/settings" onClick={() => setMobileMenuOpen(false)}>
                          <Settings className="h-4 w-4 mr-2" />
                          Settings
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" className="w-full" onClick={() => { signOut(); setMobileMenuOpen(false); }}>
                        <LogOut className="h-4 w-4 mr-2" />
                        Sign Out
                      </Button>
                    </>
                  ) : (
                    <Button variant="default" size="sm" className="w-full" asChild>
                      <Link to="/auth" onClick={() => setMobileMenuOpen(false)}>Sign In</Link>
                    </Button>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Desktop Theme Toggle */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="hidden lg:flex"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {mounted ? (
              resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </Button>
          
          {/* 3-Dots Menu with Export Options */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="hidden lg:flex">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => setShowPDFExport(true)}>
                <FileDown className="h-4 w-4 mr-2" />
                Export PDF Report
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-2" />
                Print Page
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="icon" className="hidden lg:flex" asChild>
            <Link to="/settings">
              <Settings className="w-4 h-4" />
            </Link>
          </Button>
          
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden lg:flex">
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
            <Button variant="default" size="sm" className="hidden lg:flex" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
          )}
        </div>
      </nav>
      
      {/* PDF Export Dialog */}
      <WeatherPDFExport isOpen={showPDFExport} onClose={() => setShowPDFExport(false)} />
    </header>
  );
};

export default Header;