export const AVAILABLE_LIGHTCURVES: Record<string, { file: string; transitDepth: string; period: string; description: string }> = {
  'wasp-12-b': { file: '/data/lightcurve-wasp-12-b.json', transitDepth: '1.15%', period: '1.09', description: 'Hot Jupiter being slowly consumed by its star. Transit depth: 1.15%' },
  'wasp-121-b': { file: '/data/lightcurve-wasp-121-b.json', transitDepth: '1.76%', period: '1.27', description: 'Ultra-hot Jupiter with metal clouds and iron rain. Transit depth: 1.76%' },
  'hat-p-7-b': { file: '/data/lightcurve-hat-p-7-b.json', transitDepth: '0.59%', period: '2.20', description: 'One of the first exoplanets observed by Kepler. Transit depth: 0.59%' },
  'kepler-10-b': { file: '/data/lightcurve-kepler-10-b.json', transitDepth: '0.56%', period: '0.84', description: 'First confirmed rocky exoplanet. Transit depth: 0.56%' },
  'toi-700-d': { file: '/data/lightcurve-toi-700-d.json', transitDepth: '0.64%', period: '37.43', description: 'Earth-sized planet in the habitable zone. Transit depth: 0.64%' },
  'kepler-442-b': { file: '/data/lightcurve-kepler-442-b.json', transitDepth: '0.04%', period: '112.31', description: 'Super-Earth in the habitable zone of a K-type star' },
  'kepler-186-f': { file: '/data/lightcurve-kepler-186-f.json', transitDepth: '0.02%', period: '129.94', description: 'First Earth-sized planet found in a habitable zone' },
  'kepler-452-b': { file: '/data/lightcurve-kepler-452-b.json', transitDepth: '0.01%', period: '384.84', description: "Earth's cousin — similar size, similar star, similar orbit" },
  'lhs-1140-b': { file: '/data/lightcurve-lhs-1140-b.json', transitDepth: '0.45%', period: '24.74', description: 'Rocky super-Earth, prime JWST target for atmosphere study' },
  '55-cnc-e': { file: '/data/lightcurve-55-cnc-e.json', transitDepth: '0.07%', period: '0.74', description: 'Super-Earth so hot its surface may be molten lava. Transit depth: 0.07%' },
  'hd-209458-b': { file: '/data/lightcurve-hd-209458-b.json', transitDepth: '1.56%', period: '3.52', description: 'First exoplanet observed transiting — nicknamed Osiris' },
  'trappist-1-e': { file: '/data/lightcurve-trappist-1-e.json', transitDepth: '0.36%', period: '6.10', description: 'Most promising habitable zone planet in the TRAPPIST-1 system' },
  'kelt-9-b': { file: '/data/lightcurve-kelt-9-b.json', transitDepth: '0.67%', period: '1.48', description: 'Hottest known exoplanet (4,600K) — hotter than most stars' },
  'gj-367-b': { file: '/data/lightcurve-gj-367-b.json', transitDepth: '0.03%', period: '0.32', description: 'Ultra-short period planet — a year lasts only 7.7 hours' },
  'toi-1431-b': { file: '/data/lightcurve-toi-1431-b.json', transitDepth: '0.82%', period: '2.65', description: 'One of the hottest known hot Jupiters' },
  'hd-189733-b': { file: '/data/lightcurve-hd-189733-b.json', transitDepth: '2.41%', period: '2.22', description: 'Blue planet with glass rain and 8,700 km/h winds' },
};

export function getLightCurveInfo(planetId: string) {
  return AVAILABLE_LIGHTCURVES[planetId] || null;
}

export function hasLightCurve(planetId: string) {
  return planetId in AVAILABLE_LIGHTCURVES;
}
