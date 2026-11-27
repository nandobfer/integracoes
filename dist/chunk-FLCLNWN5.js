"use client";

// src/react/ui/form-grid.ts
var LAST_ODD_FULL_ROW = "sm:[&>*:last-child:nth-child(odd)]:col-span-2";
var FORM_GRID = `grid gap-4 sm:grid-cols-2 ${LAST_ODD_FULL_ROW}`;
var FORM_GRID_COMPACT = `grid gap-3 sm:grid-cols-2 ${LAST_ODD_FULL_ROW}`;
var FORM_GRID_WIDE = `grid gap-5 sm:grid-cols-2 ${LAST_ODD_FULL_ROW}`;
var FORM_GRID_3 = "grid gap-4 sm:grid-cols-3";

export {
  FORM_GRID,
  FORM_GRID_COMPACT,
  FORM_GRID_WIDE,
  FORM_GRID_3
};
