import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Settings, Activity } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const Header = () => {
  const location = useLocation();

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
        <nav className="hidden md:flex items-center gap-6">
          <Button variant={location.pathname === "/" ? "default" : "ghost"} size="sm" asChild>
            <Link to="/">Home</Link>
          </Button>
          <Button variant={location.pathname === "/about" ? "default" : "ghost"} size="sm" asChild>
            <Link to="/about">About</Link>
          </Button>
          <Button variant={location.pathname === "/alerts" ? "default" : "outline"} size="sm" asChild>
            <Link to="/alerts">
              <Bell className="w-4 h-4 mr-2" />
              Alerts
              <Badge variant="secondary" className="ml-2 bg-live text-background">3</Badge>
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <Link to="/settings">
              <Settings className="w-4 h-4" />
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
};

export default Header;