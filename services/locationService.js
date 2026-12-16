import * as Location from 'expo-location';

import { CONFIG } from '../constants/config';

const EARTH_RADIUS_KM = 6371;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(from, to) {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function estimateEtaMinutes(distanceKm) {
  const basePrepMins = 10;
  const travelMins = Math.round(distanceKm * 5.2);
  return Math.max(12, basePrepMins + travelMins);
}

export async function detectCurrentLocation() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        granted: false,
        needsSelection: true,
        area: 'Select location',
        city: 'Tap to choose city',
        areaLabel: 'Select location',
        coordinates: CONFIG.DEFAULT_COORDS,
        isLiveGps: false,
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const coordinates = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };

    try {
      const [place] = await Location.reverseGeocodeAsync(coordinates);
      if (place) {
        const area =
          place.subregion || place.district || place.street || place.name || 'Current Area';
        const city = place.city || place.region || 'Bengaluru';
        return {
          granted: true,
          needsSelection: false,
          area,
          city,
          areaLabel: area,
          coordinates,
          isLiveGps: true,
        };
      }
    } catch {
      // Reverse geocoding can fail offline; keep GPS coords
    }

    return {
      granted: true,
      needsSelection: false,
      area: 'Current GPS Location',
      city: 'Nearby',
      areaLabel: 'Current GPS Location',
      coordinates,
      isLiveGps: true,
    };
  } catch {
    return {
      granted: false,
      needsSelection: true,
      area: 'Select location',
      city: 'Tap to choose city',
      areaLabel: 'Select location',
      coordinates: CONFIG.DEFAULT_COORDS,
      isLiveGps: false,
    };
  }
}
