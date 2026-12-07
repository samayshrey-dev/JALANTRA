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
}));

describe('App routing & sidebar navigation across all 8 pages', () => {
  it('navigates cleanly across all eight routes', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(/Chennai Urban Water Risk Overview/i)).toBeInTheDocument();

    const routeChecks = [
      { link: 'Risk Map', heading: /Chennai Spatial Risk Map/i },
      { link: 'Groundwater', heading: /Groundwater Depletion Analytics/i },
      { link: 'Water Scarcity', heading: /Water Scarcity Analytics/i },
      { link: 'Flood Analytics', heading: /Urban Flood Susceptibility Analytics/i },
      { link: 'Water Quality', heading: /Water Quality & Contamination Analytics/i },
      { link: 'Alerts', heading: /Alert & Screening Queue/i },
      { link: 'Reports', heading: /Analytical Reports & Provenance Export/i },
    ];

    const sidebar = screen.getByRole('complementary', { name: /primary navigation/i });
    for (const item of routeChecks) {
      await user.click(
        within(sidebar).getByRole('link', { name: new RegExp(item.link, 'i') })
      );
      expect(
        await screen.findByRole('heading', { level: 1, name: item.heading })
      ).toBeInTheDocument();
    }
  });
});
