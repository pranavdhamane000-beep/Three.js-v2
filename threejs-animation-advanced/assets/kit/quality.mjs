/**
 * GPU quality budgets: output delivery size is independent of reflection, shadow, and sky resolution.
 */
export const PROFILES = Object.freeze({
  preview: Object.freeze({
    name: 'preview',
    reflectionWidth: 450,
    shadowSize: 1024,
    skyWidth: 1024,
    skySamples: 24,
  }),
  high: Object.freeze({
    name: 'high',
    reflectionWidth: 810,
    shadowSize: 2048,
    skyWidth: 1536,
    skySamples: 34,
  }),
  ultra: Object.freeze({
    name: 'ultra',
    reflectionWidth: 1080,
    shadowSize: 4096,
    skyWidth: 2048,
    skySamples: 48,
  }),
});

/**
 * Resolve a named GPU quality profile.
 * @param {'preview'|'high'|'ultra'} [name='high']
 * @returns {{ name: string, reflectionWidth: number, shadowSize: number, skyWidth: number, skySamples: number }}
 */
export function qualityFor(name = 'high') {
  if (!PROFILES[name]) throw new Error(`Unknown quality profile: ${name}`);
  return PROFILES[name];
}
