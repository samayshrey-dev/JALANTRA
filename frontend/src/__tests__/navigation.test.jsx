import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => <div style={{ width: 600, height: 240 }}>{children}</div>,
  };
});

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => <div data-testid="leaflet-tiles" />,
  GeoJSON: () => <div data-testid="leaflet-geojson" />,
  CircleMarker: ({ children }) => <div>{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  Tooltip: ({ children }) => <div>{children}</div>,
  useMap: () => ({ zoomIn: vi.fn(), zoomOut: vi.fn(), setView: vi.fn(), invalidateSize: vi.fn() }),
  useMapEvents: () => null,
}));

describe('Landing page & BranchedMenu console navigation', () => {
  it('renders public landing page at / and navigates across all console routes via BranchedMenu', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Public Landing Page at /
    const brandMatches = await screen.findAllByText(/India Water Intelligence Initiative/i);
    expect(brandMatches[0]).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /Understanding Chennai's Water Challenges\./i })
    ).toBeInTheDocument();

    // Enter Dashboard at /dashboard
    await user.click(screen.getAllByRole('link', { name: /open dashboard/i })[0]);
    expect(
      await screen.findByRole('heading', { level: 1, name: /Chennai Urban Water Overview/i })
    ).toBeInTheDocument();

    const sidebar = screen.getByRole('complementary', { name: /primary navigation/i });
    const routeChecks = [
      { label: 'Risk Map', heading: /Chennai Spatial Risk Map/i },
      { label: 'Groundwater', heading: /Groundwater Depletion Analytics/i },
      { label: 'Water Scarcity', heading: /Scarcity Analytics/i },
      { label: 'Flood Intelligence', heading: /Urban Flood Susceptibility Analytics/i },
      { label: 'Water Quality', heading: /Water Quality & Contamination Analytics/i },
      { label: 'Alerts', heading: /Alert & Screening Queue/i },
      { label: 'Reports', heading: /Analytical Reports & Provenance Export/i },
      { label: 'Settings', heading: /System Configuration & Preferences/i },
    ];

    for (const item of routeChecks) {
      await user.click(
        within(sidebar).getByRole('treeitem', { name: new RegExp(item.label, 'i') })
      );
      expect(
        await screen.findByRole('heading', { level: 1, name: item.heading })
      ).toBeInTheDocument();
    }
  }, 15000);
});
