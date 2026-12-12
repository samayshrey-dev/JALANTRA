import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PreferencesProvider } from '../context/PreferencesContext';
import { ToastProvider } from '../context/ToastContext';
import { FilterProvider } from '../context/FilterContext';
import { AlertProvider } from '../context/AlertContext';
import ScarcityPage from '../pages/ScarcityPage';
import ReportsPage from '../pages/ReportsPage';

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
  CircleMarker: ({ children }) => <div data-testid="leaflet-marker">{children}</div>,
  Tooltip: ({ children }) => <span>{children}</span>,
  Popup: ({ children }) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn(), zoomIn: vi.fn(), zoomOut: vi.fn(), invalidateSize: vi.fn(), getSize: () => ({ x: 600, y: 340 }) }),
  useMapEvents: () => null,
}));

function renderWithProviders(ui) {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PreferencesProvider>
        <ToastProvider>
          <FilterProvider>
            <AlertProvider>{ui}</AlertProvider>
          </FilterProvider>
        </ToastProvider>
      </PreferencesProvider>
    </MemoryRouter>
  );
}

describe('ScarcityPage and ReportsPage flows', () => {
  it('runs scarcity assessment on ScarcityPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ScarcityPage />);

    const submitBtn = await screen.findByRole('button', { name: /run scarcity assessment/i });
    await waitFor(() => {
      expect(submitBtn).toBeEnabled();
    });

    await user.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText('Not provided by model')).toBeInTheDocument();
    });
  });

  it('filters report rows by module using custom Select on ReportsPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReportsPage />);

    expect(
      await screen.findByRole('heading', { level: 1, name: /Reports and Insights/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /filter report by module/i }));
    await user.click(screen.getByRole('button', { name: /flood intelligence/i }));

    expect(screen.getByText(/South Coastal Reference Zone/i)).toBeInTheDocument();
    expect(screen.queryByText(/North Chennai Reference Zone/i)).not.toBeInTheDocument();
  });
});
