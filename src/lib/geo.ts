/**
 * Haversine distance in meters between two GPS coordinates.
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function verifyBranchProximity(
  customerLat: number,
  customerLng: number,
  branchLat: number,
  branchLng: number,
  maxRadiusMeters = 100
): { allowed: boolean; distanceMeters: number } {
  const distanceMeters = Math.round(
    haversineDistanceMeters(customerLat, customerLng, branchLat, branchLng)
  );
  return {
    allowed: distanceMeters <= maxRadiusMeters,
    distanceMeters,
  };
}
