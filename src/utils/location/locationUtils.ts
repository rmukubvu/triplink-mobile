/**
 * Calculates the distance between two coordinates in kilometers
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance;
};

/**
 * Converts degrees to radians
 */
const deg2rad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

/**
 * Checks if a location is within a geofence
 */
export const isWithinGeofence = (
  currentLat: number,
  currentLon: number,
  geofenceLat: number,
  geofenceLon: number,
  radiusInKm: number
): boolean => {
  const distance = calculateDistance(currentLat, currentLon, geofenceLat, geofenceLon);
  return distance <= radiusInKm;
};

/**
 * Formats coordinates for display
 */
export const formatCoordinates = (latitude: number, longitude: number): string => {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
};

/**
 * Estimates time of arrival based on distance and average speed
 */
export const estimateETA = (
  distanceInKm: number,
  averageSpeedKmh: number
): { hours: number; minutes: number } => {
  const totalHours = distanceInKm / averageSpeedKmh;
  const hours = Math.floor(totalHours);
  const minutes = Math.round((totalHours - hours) * 60);
  return { hours, minutes };
};