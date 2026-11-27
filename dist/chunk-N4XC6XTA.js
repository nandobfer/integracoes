"use client";
import {
  urlFilterCodecs,
  useUrlFilters
} from "./chunk-BJW337KG.js";
import {
  DATE_PRESET
} from "./chunk-XJBWIK3P.js";

// src/integrations/ia/features/ai/hooks/useUsageRange.ts
import { useMemo } from "react";
var RANGE_SCHEMA = { usageFrom: urlFilterCodecs.string(), usageTo: urlFilterCodecs.string() };
function useUsageRange() {
  const defaults = useMemo(() => {
    const period = DATE_PRESET.month.getRange();
    return { usageFrom: period.startDate, usageTo: period.endDate };
  }, []);
  const [range, setRange] = useUrlFilters(defaults, RANGE_SCHEMA);
  return { range, setRange, defaults };
}

export {
  useUsageRange
};
