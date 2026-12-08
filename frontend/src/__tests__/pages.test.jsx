import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PreferencesProvider } from '../context/PreferencesContext';
import { ToastProvider } from '../context/ToastContext';
import { FilterProvider } from '../context/FilterContext';
import { AlertProvider } from '../context/AlertContext';
import GroundwaterPage from '../pages/GroundwaterPage';
import FloodingPage from '../pages/FloodingPage';
import ContaminationPage from '../pages/ContaminationPage';
import AlertsPage from '../pages/AlertsPage';
import RiskMapPage from '../pages/RiskMapPage';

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

describe('Domain pages and interactive flows', () => {
  it('runs a groundwater forecast on GroundwaterPage and shows null confidence', async () => {
    const user = userEvent.setup();
    renderWithProviders(<GroundwaterPage />);

    const submitBtn = await screen.findByRole('button', { name: /run groundwater forecast/i });
    await waitFor(() => {
      expect(submitBtn).toBeEnabled();
    });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Not provided by model')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/mock-stub-v0/i).length).toBeGreaterThanOrEqual(1);
  });

  it('displays explicit susceptibility-not-forecasting disclaimer on FloodingPage', async () => {
    renderWithProviders(<FloodingPage />);
    expect(
      await screen.findByText(/NOT a real-time flood forecasting system/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId('leaflet-map')).toBeInTheDocument();
  });

  it('displays water-quality evidence guardrail on ContaminationPage', async () => {
    renderWithProviders(<ContaminationPage />);
    expect(
      await screen.findByText(/never declared safe or unsafe without validated laboratory evidence/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: /Water Quality/i })
    ).toBeInTheDocument();
  });

  it('acknowledges an active alert and confirms resolution modal on AlertsPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AlertsPage />);

    const ackButtons = await screen.findAllByRole('button', { name: /acknowledge/i });
    const initialCount = ackButtons.length;
    await user.click(ackButtons[0]);

    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /acknowledge/i }).length).toBe(
        initialCount - 1
      );
    });

    const resolveButtons = screen.getAllByRole('button', { name: /^resolve$/i });
    await user.click(resolveButtons[0]);
    expect(await screen.findByRole('dialog', { name: /resolve alert/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /mark resolved/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /resolve alert/i })).not.toBeInTheDocument();
    });
  });

  it('renders Phase 4 RiskMapPage layer controls and clearly labels mock fallback under offline tests', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RiskMapPage />);
    expect(
      await screen.findByRole('button', { name: /Flood Hotspots \(2015\/20\)/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Chennai Rivers/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Filter by location granularity/i }));
    expect(screen.getByRole('option', { name: /GCC Wards \(200\)/i })).toBeInTheDocument();
    expect(screen.getByText(/Demo Mock Viewport/i)).toBeInTheDocument();
  });
});
