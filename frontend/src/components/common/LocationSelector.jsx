import { MapPin } from 'lucide-react';
import { useFilters } from '../../context/FilterContext';
import Select from '../ui/Select';

const TYPE_SORT_ORDER = {
  city: 0,
  zone: 1,
  station: 2,
  ward: 3,
  district: 4,
};

export default function LocationSelector({
  value,
  onChange,
  filterModule,
  locationTypeFilter,
  label = 'Study Location',
  className = '',
}) {
  const { locations, selectedLocationId, setSelectedLocationId, loadingLocations } = useFilters();
  const currentId = value !== undefined ? value : selectedLocationId;
  const handleChange = onChange || setSelectedLocationId;

  let filtered = filterModule
    ? locations.filter((loc) => loc.supported_modules?.includes(filterModule))
    : locations;

  if (locationTypeFilter && locationTypeFilter !== 'all') {
    filtered = filtered.filter((loc) => loc.location_type === locationTypeFilter);
  }

  const sorted = [...filtered].sort((a, b) => {
    const typeDiff = (TYPE_SORT_ORDER[a.location_type] ?? 9) - (TYPE_SORT_ORDER[b.location_type] ?? 9);
    if (typeDiff !== 0) return typeDiff;
    return String(a.name).localeCompare(String(b.name));
  });

  const resolvedValue = sorted.some((l) => l.id === currentId) ? currentId : sorted[0]?.id || currentId;

  const options = sorted.map((loc) => ({
    value: loc.id,
    label: loc.name,
    meta: loc.location_type,
  }));

  return (
    <Select
      label={label}
      icon={MapPin}
      options={options}
      value={resolvedValue}
      onChange={handleChange}
      searchable
      searchPlaceholder="Search station, zone, or ward..."
      disabled={loadingLocations}
      placeholder={loadingLocations ? 'Loading locations...' : 'Select location'}
      className={className}
    />
  );
}
