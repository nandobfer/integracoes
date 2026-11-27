// src/integrations/ia/config.ts
var appName = "app";
var AI_CONSUMPTION_ORIGIN_LABELS = {};
var keyRingNotes = {};
function aiKeyRingNote(provider) {
  return keyRingNotes[provider];
}
function configureIa(config) {
  if (config.appName) appName = config.appName;
  if (config.originLabels) Object.assign(AI_CONSUMPTION_ORIGIN_LABELS, config.originLabels);
  if (config.keyRingNotes) Object.assign(keyRingNotes, config.keyRingNotes);
}
function aiAppName() {
  return appName;
}
function aiConsumptionOriginLabel(origin) {
  return AI_CONSUMPTION_ORIGIN_LABELS[origin] ?? origin;
}

export { AI_CONSUMPTION_ORIGIN_LABELS, aiAppName, aiConsumptionOriginLabel, aiKeyRingNote, configureIa };
