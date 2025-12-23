import { GOOGLE_MAPS_API_KEY } from '../constants';

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
};

/**
 * Calculate estimated travel time between two coordinates
 */
export const calculateTravelTime = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  averageSpeedKph: number = 30 // Average city speed
): number => {
  const distance = calculateDistance(lat1, lon1, lat2, lon2);
  return (distance / averageSpeedKph) * 60; // Time in minutes
};

/**
 * Generate Google Maps directions URL
 */
export const getGoogleMapsDirections = (
  originLat?: number,
  originLng?: number,
  destLat?: number,
  destLng?: number,
  waypoints?: Array<{ lat: number; lng: number }>
): string => {
  let url = 'https://www.google.com/maps/dir/';
  
  // Add origin if provided
  if (originLat && originLng) {
    url += `${originLat},${originLng}/`;
  }
  
  // Add waypoints
  if (waypoints && waypoints.length > 0) {
    waypoints.forEach(point => {
      url += `${point.lat},${point.lng}/`;
    });
  }
  
  // Add destination
  if (destLat && destLng) {
    url += `${destLat},${destLng}`;
  }
  
  return url;
};

/**
 * Get optimized route using Google Directions API
 */
export const getOptimizedRoute = async (
  origin: { lat: number; lng: number },
  destinations: Array<{ lat: number; lng: number }>,
  travelMode: 'driving' | 'walking' | 'bicycling' | 'transit' = 'driving'
): Promise<any> => {
  try {
    // For production, you would call Google Directions API here
    // This is a simplified version for demonstration
    const waypoints = destinations.map(dest => `${dest.lat},${dest.lng}`).join('|');
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destinations[destinations.length - 1]?.lat},${destinations[destinations.length - 1]?.lng}&waypoints=${waypoints}&mode=${travelMode}&key=${GOOGLE_MAPS_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK') {
      return {
        routes: data.routes,
        optimized: true,
        totalDistance: data.routes[0]?.legs.reduce((sum: number, leg: any) => sum + leg.distance.value, 0) || 0,
        totalDuration: data.routes[0]?.legs.reduce((sum: number, leg: any) => sum + leg.duration.value, 0) || 0,
      };
    } else {
      throw new Error(`Google API Error: ${data.status}`);
    }
  } catch (error) {
    console.error('Route optimization error:', error);
    // Fallback: return destinations in original order
    return {
      routes: [],
      optimized: false,
      totalDistance: 0,
      totalDuration: 0,
    };
  }
};

/**
 * Convert address to coordinates using Google Geocoding API
 */
export const geocodeAddress = async (address: string): Promise<{ lat: number; lng: number } | null> => {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return { lat: location.lat, lng: location.lng };
    } else {
      console.error('Geocoding failed:', data.status);
      return null;
    }
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
};

/**
 * Reverse geocode coordinates to address
 */
export const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === 'OK' && data.results.length > 0) {
      return data.results[0].formatted_address;
    } else {
      console.error('Reverse geocoding failed:', data.status);
      return null;
    }
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
};

/**
 * Generate ETA (Estimated Time of Arrival)
 */
export const generateETA = (
  destination: { lat: number; lng: number },
  currentLocation: { lat: number; lng: number },
  currentTraffic: 'light' | 'moderate' | 'heavy' = 'moderate'
): { eta: string; estimatedMinutes: number } => {
  const travelTimeMinutes = calculateTravelTime(
    currentLocation.lat,
    currentLocation.lng,
    destination.lat,
    destination.lng
  );
  
  // Adjust for traffic conditions
  const trafficMultipliers = {
    light: 0.8,
    moderate: 1.0,
    heavy: 1.5,
  };
  
  const adjustedTimeMinutes = travelTimeMinutes * trafficMultipliers[currentTraffic];
  const estimatedMinutes = Math.round(adjustedTimeMinutes);
  
  const eta = new Date(Date.now() + estimatedMinutes * 60 * 1000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  
  return { eta, estimatedMinutes };
};

/**
 * Check if a point is within a radius of another point
 */
export const isWithinRadius = (
  point1: { lat: number; lng: number },
  point2: { lat: number; lng: number },
  radiusKm: number
): boolean => {
  const distance = calculateDistance(point1.lat, point1.lng, point2.lat, point2.lng);
  return distance <= radiusKm;
};

/**
 * Format distance for display
 */
export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  } else {
    return `${distanceKm.toFixed(1)}km`;
  }
};

/**
 * Format duration for display
 */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  } else {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    return `${hours}h ${remainingMinutes}m`;
  }
};

/**
 * Generate a unique order tracking ID
 */
export const generateOrderId = (): string => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `${timestamp}-${randomStr}`.toUpperCase();
};

/**
 * Validate coordinates
 */
export const isValidCoordinate = (lat: number, lng: number): boolean => {
  return (
    lat >= -90 && 
    lat <= 90 && 
    lng >= -180 && 
    lng <= 180 &&
    !isNaN(lat) && 
    !isNaN(lng)
  );
};

/**
 * Get compass direction between two points
 */
export const getCompassDirection = (
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): string => {
  const bearing = Math.atan2(to.lng - from.lng, to.lat - from.lat) * (180 / Math.PI);
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
};

/**
 * Smooth GPS coordinates to reduce jitter
 */
export const smoothCoordinates = (
  coordinates: Array<{ lat: number; lng: number; timestamp: number }>,
  smoothingFactor: number = 0.1
): Array<{ lat: number; lng: number; timestamp: number }> => {
  if (coordinates.length < 2) return coordinates;
  
  const smoothed = [coordinates[0]]; // Keep first point as is
  
  for (let i = 1; i < coordinates.length; i++) {
    const prev = smoothed[i - 1];
    const curr = coordinates[i];
    
    const smoothedLat = prev.lat + (curr.lat - prev.lat) * smoothingFactor;
    const smoothedLng = prev.lng + (curr.lng - prev.lng) * smoothingFactor;
    
    smoothed.push({
      lat: smoothedLat,
      lng: smoothedLng,
      timestamp: curr.timestamp,
    });
  }
  
  return smoothed;
};

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}