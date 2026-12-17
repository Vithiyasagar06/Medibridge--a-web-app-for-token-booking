import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  badgeTone?: "forest" | "sage";
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  badgeTone = "forest",
}: StatCardProps) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card border border-[#E6ECE7] flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#5A655E] truncate">{label}</p>
        <p className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-[#1A1F1C]">
          {value}
        </p>
        {sublabel ? (
          <p className="mt-1 text-xs text-[#5A655E] truncate">{sublabel}</p>
        ) : null}
      </div>
      <div
        className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${
          badgeTone === "forest"
            ? "bg-[#265134] text-white"
            : "bg-[#E7F0EA] text-[#265134]"
        }`}
      >
        {icon}
      </div>
    </div>
  );
}
