import { NavLink, useLocation } from "react-router-dom";
import { Home, Map, BarChart3, MessageSquare, Settings } from "lucide-react";

const BottomNav = () => {
  const location = useLocation();
  
  const navItems = [
    { to: "/home", icon: Home, label: "Home" },
    { to: "/map", icon: Map, label: "Map" },
    { to: "/dashboard", icon: BarChart3, label: "Dashboard" },
    { to: "/weather-chat", icon: MessageSquare, label: "AI Chat" },
    { to: "/settings", icon: Settings, label: "Settings" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-lg border-t border-border md:hidden safe-area-bottom">
      <div className="flex items-center justify-around py-2">
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = location.pathname === to || 
            (to === "/" && location.pathname === "/");
          
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : ""}`} />
              <span className="text-[10px] font-medium">{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
