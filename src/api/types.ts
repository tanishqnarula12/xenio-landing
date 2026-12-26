// The states XENIO can be in, as in the app (ui/src/api/types.ts).
export const ORB_STATES = [
  "DISCONNECTED", "CONNECTING", "INITIALIZING", "IDLE", "LISTENING", "PROCESSING", "THINKING", "SEARCHING",
  "PLANNING", "ORCHESTRATING", "EXECUTING", "SPEAKING", "WAITING_APPROVAL", "PAUSED", "COMPLETED", "ERROR",
] as const;
export type OrbState = (typeof ORB_STATES)[number];
