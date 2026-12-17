// Convert RA/Dec/Distance to 3D Cartesian coordinates
export function toCartesian(ra: number, dec: number, distance: number) {
  const raRad = (ra * Math.PI) / 180;
  const decRad = (dec * Math.PI) / 180;
  return {
    x: distance * Math.cos(decRad) * Math.cos(raRad),
    y: distance * Math.cos(decRad) * Math.sin(raRad),
    z: distance * Math.sin(decRad),
  };
}

// Log scale for visualization (so nearby stars aren't all clustered)
export function logScale(distance: number, maxDist: number = 2000): number {
  return Math.log10(1 + distance) / Math.log10(1 + maxDist);
}

// Get star color from spectral type / temperature
export function starColor(starTemp: number | null): string {
  if (!starTemp) return "#ffffff";
  if (starTemp > 25000) return "#9bb0ff"; // O: blue
  if (starTemp > 10000) return "#aabfff"; // B: blue-white
  if (starTemp > 7500) return "#cad7ff"; // A: white-blue
  if (starTemp > 6000) return "#fff4ea"; // F: white-yellow
  if (starTemp > 5200) return "#ffedcd"; // G: yellow (like Sun)
  if (starTemp > 3700) return "#ffd2a1"; // K: orange
  return "#ffcc6f"; // M: red-orange
}

// Convert RA/Dec (equatorial) to Galactic coordinates (l, b) in degrees
// Using J2000 North Galactic Pole: RA=192.85°, Dec=27.13°, l_NCP=122.93°
// Convert galactic l, b (degrees), distance (parsecs) to position relative to Sol (in ly)
export function galacticToSolRelative(l: number, b: number, distParsecs: number): { x: number; y: number; z: number } {
  const distLy = distParsecs * 3.26156;
  const lRad = l * Math.PI / 180;
  const bRad = b * Math.PI / 180;
  return {
    x: distLy * Math.cos(bRad) * Math.cos(lRad), // toward galactic center
    y: distLy * Math.cos(bRad) * Math.sin(lRad), // toward l=90°
    z: distLy * Math.sin(bRad),                   // toward galactic north
  };
}

export function toGalactic(ra: number, dec: number): { l: number; b: number } {
  const toRad = Math.PI / 180;
  const raNGP = 192.85 * toRad;
  const decNGP = 27.13 * toRad;
  const lNCP = 122.93 * toRad;

  const raRad = ra * toRad;
  const decRad = dec * toRad;

  const sinB =
    Math.sin(decNGP) * Math.sin(decRad) +
    Math.cos(decNGP) * Math.cos(decRad) * Math.cos(raRad - raNGP);
  const b = Math.asin(sinB);

  const cosB = Math.cos(b);
  const sinLoff =
    (Math.cos(decRad) * Math.sin(raRad - raNGP)) / cosB;
  const cosLoff =
    (Math.cos(decNGP) * Math.sin(decRad) -
      Math.sin(decNGP) * Math.cos(decRad) * Math.cos(raRad - raNGP)) /
    cosB;
  const lOff = Math.atan2(sinLoff, cosLoff);
  let l = (lNCP - lOff) / toRad;
  if (l < 0) l += 360;
  if (l >= 360) l -= 360;

  return { l, b: b / toRad };
}
