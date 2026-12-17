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
    <div className="rounded-2xl bg-white p-5 shadow-card border border-[#E6ECE7]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#1A1F1C]">{title}</h3>
        <span className="inline-flex items-center rounded-full bg-[#F4F6F4] px-3 py-1 text-xs font-medium text-[#5A655E] border border-[#E6ECE7]">
          {badgeText}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="shrink-0">
          <p className="text-3xl font-bold tracking-tight text-[#1A1F1C]">
            {metricValue}
          </p>
          <p className="mt-1 text-xs text-[#5A655E]">{metricCaption}</p>
        </div>

        <div className="flex items-end gap-2 sm:gap-2.5 h-24 pt-2 flex-1 justify-end">
          {data.map((item) => {
            const pct =
              item.value === 0
                ? 8
                : Math.max(18, Math.round((item.value / maxVal) * 100));
            return (
              <div
                key={item.label}
                title={item.hint ?? `${item.label}: ${item.value}`}
                className="flex flex-col items-center justify-end h-full min-w-[24px] sm:min-w-[28px]"
              >
                <div className="w-6 sm:w-7 flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg rounded-b-sm transition-all duration-500 ${
                      item.value > 0 ? "bg-[#CBE0D1]" : "bg-[#EFF3F0]"
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="mt-1.5 text-[10px] font-medium text-[#5A655E]">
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
