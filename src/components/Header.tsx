import { Button } from "@/components/ui/button";
import { Bell, Settings, User, LogOut, Menu, Moon, Sun, MoreVertical, FileDown, Printer, ChevronDown } from "lucide-react";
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

  const mainNavItems = [
    { to: "/", label: "Home", end: true },
    { to: "/forecast", label: "Forecast" },
    { to: "/dashboard", label: "Dashboard" },
    { to: "/map", label: "Map" },
    { to: "/compare", label: "Compare" },
    { to: "/weather-chat", label: "AI Chat" },
  ];

  const moreNavItems = [
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
    { to: "/alerts", label: "Alerts" },
  ];

  return (
    <header className="w-full bg-background/95 backdrop-blur-lg border-b border-border sticky top-0 z-50">
      <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 sm:h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/home" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm sm:text-base">A</span>
            </div>
            <span className="text-base sm:text-lg font-bold text-foreground hidden sm:block">AirCheckNow</span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {mainNavItems.map(({ to, label, end }) => (
              <NavLink 
                key={to}
                to={to} 
                end={end}
                className={({ isActive }) => 
                  `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive 
                      ? 'bg-primary/10 text-primary' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            
            {/* More dropdown for secondary items */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground" aria-label="More navigation links">
                  More
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {moreNavItems.map(({ to, label }) => (
                  <DropdownMenuItem key={to} asChild>
                    <Link to={to}>{label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Theme toggle */}
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-9 w-9"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {mounted ? (
                resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </Button>

            {/* Desktop: More options */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden sm:flex h-9 w-9" aria-label="More options">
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

            {/* Desktop: Settings */}
            <Button variant="ghost" size="icon" className="hidden sm:flex h-9 w-9" asChild aria-label="Open settings">
              <Link to="/settings" aria-label="Open settings">
                <Settings className="w-4 h-4" />
              </Link>
            </Button>
            
            {/* User menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="User menu">
                    <User className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b border-border">
                    <p className="text-sm font-medium truncate">{profile?.full_name || user.email}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link to="/settings">
                      <Settings className="h-4 w-4 mr-2" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut} className="text-destructive">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button size="sm" className="hidden sm:flex h-9" asChild>
                <Link to="/auth">Sign In</Link>
              </Button>
            )}

            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Open mobile menu">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[85vw] sm:w-[350px] p-0">
                <div className="flex flex-col h-full">
                  {/* Mobile nav header */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                        <span className="text-primary-foreground font-bold">A</span>
                      </div>
                      <span className="text-lg font-bold">AirCheckNow</span>
                    </div>
                  </div>
                  
                  {/* Navigation links */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-1">
                    {[...mainNavItems, ...moreNavItems].map((item) => (
                      <NavLink 
                        key={item.to}
                        to={item.to} 
                        end={'end' in item && item.end === true ? true : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) => 
                          `flex items-center px-4 py-3 rounded-lg text-base font-medium transition-colors ${
                            isActive 
                              ? 'bg-primary/10 text-primary' 
                              : 'text-foreground hover:bg-muted'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                    
                    {/* Home page tabs */}
                    {location.pathname === "/" && (
                      <div className="pt-4 mt-4 border-t border-border">
                        <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Sections
                        </p>
                        {['overview', 'location', 'cities', 'historical', 'alerts', 'health'].map((tab) => (
                          <button 
                            key={tab}
                            onClick={() => handleTabClick(tab)}
                            className={`w-full text-left px-4 py-3 rounded-lg text-base font-medium transition-colors capitalize ${
                              activeTab === tab 
                                ? 'bg-primary/10 text-primary' 
                                : 'text-foreground hover:bg-muted'
                            }`}
                          >
                            {tab === 'location' ? 'My Location' : 
                             tab === 'cities' ? 'World Cities' : tab}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Mobile footer actions */}
                  <div className="p-4 border-t border-border space-y-3">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full justify-start"
                      onClick={() => { setShowPDFExport(true); setMobileMenuOpen(false); }}
                    >
                      <FileDown className="h-4 w-4 mr-2" />
                      Export PDF Report
                    </Button>
                    
                    {user ? (
                      <div className="space-y-2">
                        <div className="px-3 py-2 bg-muted rounded-lg">
                          <p className="text-sm font-medium truncate">{profile?.full_name || user.email}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full justify-start"
                          onClick={() => { signOut(); setMobileMenuOpen(false); }}
                        >
                          <LogOut className="h-4 w-4 mr-2" />
                          Sign Out
                        </Button>
                      </div>
                    ) : (
                      <Button className="w-full" asChild>
                        <Link to="/auth" onClick={() => setMobileMenuOpen(false)}>
                          Sign In
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
      
      <WeatherPDFExport isOpen={showPDFExport} onClose={() => setShowPDFExport(false)} />
    </header>
  );
};

export default Header;
