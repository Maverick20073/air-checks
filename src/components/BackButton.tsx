import { Button } from "@/components/ui/button";
import { ArrowLeft, X } from "lucide-react";

interface BackButtonProps {
  onClick: () => void;
  variant?: "back" | "close";
  className?: string;
  size?: "sm" | "md" | "lg";
}

const BackButton = ({ 
  onClick, 
  variant = "back", 
  className = "",
  size = "md"
}: BackButtonProps) => {
  const icon = variant === "back" ? <ArrowLeft className="w-4 h-4" /> : <X className="w-4 h-4" />;
  const text = variant === "back" ? "Back" : "";
  
  const sizeClasses = {
    sm: "h-8 px-2 text-xs",
    md: "h-9 px-3 text-sm", 
    lg: "h-10 px-4 text-base"
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      className={`flex items-center gap-2 ${sizeClasses[size]} ${className}`}
    >
      {icon}
      {text}
    </Button>
  );
};

export default BackButton;