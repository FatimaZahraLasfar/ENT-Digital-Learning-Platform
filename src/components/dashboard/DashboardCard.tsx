
import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  link: string;
  className?: string;
}

const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  description,
  icon,
  link,
  className,
}) => {
  return (
    <div className={cn(
      "bg-white rounded-xl border-2 border-[#2a5086]/20 shadow-lg hover:shadow-xl transition-all",
      "p-6 flex flex-col h-full transform hover:-translate-y-1",
      className
    )}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[#2a5086] font-semibold text-lg">{title}</h3>
        <div className="text-sm text-[#259056] cursor-pointer hover:text-[#2a5086]">
          ⋮
        </div>
      </div>
      <Link 
        to={link} 
        className="flex-grow flex flex-col items-center justify-center py-4 group"
      >
        <div className="bg-[#2a5086] text-white p-6 rounded-full mb-4 transition-colors group-hover:bg-[#259056]">
          {React.cloneElement(icon as React.ReactElement, { size: 40 })}
        </div>
        <h3 className="font-semibold text-[#2a5086] text-center mb-2">{title}</h3>
        <p className="text-sm text-[#2a5086]/90 text-center leading-relaxed">
          {description}
        </p>
      </Link>
    </div>
  );
};

export default DashboardCard;
