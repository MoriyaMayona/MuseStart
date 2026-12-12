// The lesson engine includes executable checks. Only JSON data belongs in the
// voice session; structuredClone rejects those functions before start is sent.
export function voiceStateSnapshot(state) {
  return JSON.parse(JSON.stringify(state));
}
