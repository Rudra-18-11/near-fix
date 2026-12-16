import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CONFIG } from '../constants/config';
import { detectCurrentLocation } from '../services/locationService';
import { locationStorage } from '../utils/storage';

const FALLBACK_UNSELECTED = {
  area: 'Select location',
  city: 'Tap to choose city',
  areaLabel: 'Select location',
  coordinates: CONFIG.DEFAULT_COORDS,
  isLiveGps: false,
  needsSelection: true,
};

export const LocationContext = createContext(undefined);

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(FALLBACK_UNSELECTED);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isLocating, setIsLocating] = useState(true);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await locationStorage.getSavedLocation();
        if (saved && saved.area && !saved.needsSelection) {
          if (active) {
            setLocation(saved);
            setPermissionDenied(false);
          }
          return;
        }

        const detected = await detectCurrentLocation();
        if (!active) return;

        if (detected.granted) {
          setLocation(detected);
          setPermissionDenied(false);
          await locationStorage.saveLocation(detected);
        } else {
          setPermissionDenied(true);
          setLocation(FALLBACK_UNSELECTED);
        }
      } catch (err) {
        if (active) {
          setLocationError(err?.message || 'Unable to detect location.');
          setLocation(FALLBACK_UNSELECTED);
        }
      } finally {
        if (active) setIsLocating(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const refreshLocation = useCallback(async () => {
    setIsLocating(true);
    setLocationError(null);
    try {
      const detected = await detectCurrentLocation();
      if (detected.granted) {
        setLocation(detected);
        setPermissionDenied(false);
        await locationStorage.saveLocation(detected);
        return detected;
      }
      setPermissionDenied(true);
      setLocation((prev) => (prev.needsSelection ? FALLBACK_UNSELECTED : prev));
      return null;
    } catch (err) {
      setLocationError(err?.message || 'Could not access GPS.');
      return null;
    } finally {
      setIsLocating(false);
    }
  }, []);

  const selectLocation = useCallback(async ({ area, city, coordinates }) => {
    const nextLoc = {
      area,
      city,
      areaLabel: area,
      coordinates: coordinates || CONFIG.DEFAULT_COORDS,
      isLiveGps: false,
      needsSelection: false,
    };
    setLocation(nextLoc);
    setPermissionDenied(false);
    setLocationError(null);
    await locationStorage.saveLocation(nextLoc);
    return nextLoc;
  }, []);

  const value = useMemo(
    () => ({
      location,
      permissionDenied,
      isLocating,
      locationError,
      refreshLocation,
      selectLocation,
    }),
    [isLocating, location, locationError, permissionDenied, refreshLocation, selectLocation]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider');
  return ctx;
}
