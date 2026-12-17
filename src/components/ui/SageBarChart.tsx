import React from "react";

export interface SageBarDatum {
  label: string;
  value: number;
  hint?: string;
}

interface SageBarChartProps {
  title: string;
  metricValue: string;
  metricCaption: string;
  badgeText?: string;
  data: SageBarDatum[];
}

export function SageBarChart({
  title,
  metricValue,
  metricCaption,
  badgeText = "Live",
  data,
}: SageBarChartProps) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7] overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#1A1F1C] truncate">
          {title}
        </h3>
        <span className="shrink-0 inline-flex items-center rounded-full bg-[#F4F6F4] px-3 py-1 text-xs font-medium text-[#5A655E] border border-[#E6ECE7]">
          {badgeText}
        </span>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0 sm:max-w-[40%]">
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1F1C] leading-none">
            {metricValue}
          </p>
          <p className="mt-1.5 text-xs text-[#5A655E] leading-snug">
            {metricCaption}
          </p>
        </div>

        <div
          className="grid gap-1.5 sm:gap-2 h-24 pt-2 w-full sm:flex-1 min-w-0 items-end"
          style={{
            gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
          }}
        >
          {data.map((item, idx) => {
            const pct =
              item.value === 0
                ? 10
                : Math.max(20, Math.round((item.value / maxVal) * 100));
            return (
              <div
                key={`${item.label}-${idx}`}
                title={item.hint ?? `${item.label}: ${item.value}`}
                className="flex flex-col items-center justify-end h-full min-w-0"
              >
                <div className="w-full max-w-[26px] flex-1 flex items-end mx-auto">
                  <div
                    className={`w-full rounded-t-lg rounded-b-sm transition-all duration-500 ${
                      item.value > 0 ? "bg-[#CBE0D1]" : "bg-[#EFF3F0]"
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="mt-1.5 text-[10px] font-medium text-[#5A655E] truncate max-w-full">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
