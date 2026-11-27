"use client";

// src/react/adapter.ts
function defineIntegrationClient(adapter) {
  return adapter;
}
function extendIntegrationClient(adapter, extension) {
  return { ...adapter, ...extension, pages: [...adapter.pages ?? [], ...extension.pages ?? []] };
}

export {
  defineIntegrationClient,
  extendIntegrationClient
};
