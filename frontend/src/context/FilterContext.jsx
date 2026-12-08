import { createContext, useContext, useEffect, useState } from 'react';
import { locationService } from '../services/locationService';

const FilterContext = createContext(null);

export function FilterProvider({ children }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState('5y');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [locationsIsMock, setLocationsIsMock] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(true);

  useEffect(() => {
    let active = true;
    locationService
      .listAll()
      .then((res) => {
        if (!active) return;
        const list = res?.results || [];
        setLocations(list);
        setLocationsIsMock(Boolean(res?.is_mock));
        if (list.length > 0) {
          setSelectedLocationId((prev) => prev || list[0].id);
        }
      })
      .finally(() => {
        if (active) setLoadingLocations(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedLocation =
    locations.find((loc) => loc.id === selectedLocationId) || locations[0] || null;

  return (
    <FilterContext.Provider
      value={{
        studyCity: import.meta.env.VITE_DEFAULT_STUDY_CITY || 'Chennai',
        studyRegion: 'Tamil Nadu, India',
        locations,
        locationsIsMock,
        selectedLocationId,
        setSelectedLocationId,
        selectedLocation,
        searchQuery,
        setSearchQuery,
        dateRange,
        setDateRange,
        fromDate,
        setFromDate,
        toDate,
        setToDate,
        loadingLocations,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) {
    throw new Error('useFilters must be used inside FilterProvider');
  }
  return ctx;
}
