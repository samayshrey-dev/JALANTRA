import { MapPin } from 'lucide-react';
import { useFilters } from '../../context/FilterContext';
import Select from '../ui/Select';

export default function LocationSelector({
  value,
  onChange,
  filterModule,
  label = 'Study Location',
  className = '',
}) {
  const { locations, selectedLocationId, setSelectedLocationId, loadingLocations } = useFilters();
  const currentId = value !== undefined ? value : selectedLocationId;
  const handleChange = onChange || setSelectedLocationId;

  const filtered = filterModule
    ? locations.filter((loc) => loc.supported_modules?.includes(filterModule))
    : locations;

  const options = filtered.map((loc) => ({
    value: loc.id,
    label: loc.name,
    meta: loc.location_type,
  }));

  return (
    <Select
      label={label}
      icon={MapPin}
      options={options}
      value={currentId}
      onChange={handleChange}
      disabled={loadingLocations}
      placeholder={loadingLocations ? 'Loading locations...' : 'Select location'}
      className={className}
    />
  );
}
