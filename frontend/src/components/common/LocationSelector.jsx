import { MapPin } from 'lucide-react';
import { useFilters } from '../../context/FilterContext';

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

  return (
    <label className={`flex flex-col gap-1 text-xs ${className}`}>
      <span className="flex items-center gap-1.5 font-medium text-slate-300">
        <MapPin className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
        {label}
      </span>
      <select
        value={currentId}
        disabled={loadingLocations}
        onChange={(e) => handleChange(e.target.value)}
        className="rounded-md border border-slate-700 bg-[#091326] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-60"
      >
        {filtered.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name} [{loc.location_type}]
          </option>
        ))}
      </select>
    </label>
  );
}

