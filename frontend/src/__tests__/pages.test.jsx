import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FilterProvider } from '../context/FilterContext';
import { AlertProvider } from '../context/AlertContext';
import GroundwaterPage from '../pages/GroundwaterPage';
import FloodingPage from '../pages/FloodingPage';
import ContaminationPage from '../pages/ContaminationPage';
import AlertsPage from '../pages/AlertsPage';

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

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <FilterProvider>
        <AlertProvider>{ui}</AlertProvider>
      </FilterProvider>
    </MemoryRouter>
  );
}

describe('Domain pages and interactive flows', () => {
  it('runs a groundwater forecast on GroundwaterPage and shows null confidence', async () => {
    const user = userEvent.setup();
    renderWithProviders(<GroundwaterPage />);

    const select = await screen.findByRole('combobox');
    await waitFor(() => {
      expect(select.value).not.toBe('');
    });

    const submitBtn = await screen.findByRole('button', { name: /run groundwater forecast/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Not provided by model')).toBeInTheDocument();
    });
    expect(screen.getByText(/mock-stub-v0/i)).toBeInTheDocument();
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
      await screen.findByRole('heading', { level: 1, name: /Water Quality/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/never declared safe or unsafe without validated laboratory evidence/i)
    ).toBeInTheDocument();
  });

  it('allows acknowledging an active alert on AlertsPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AlertsPage />);

    const ackButtons = await screen.findAllByRole('button', { name: /acknowledge/i });
    const initialCount = ackButtons.length;
    await user.click(ackButtons[0]);

    await waitFor(() => {
      const remaining = screen.queryAllByRole('button', { name: /acknowledge/i });
      expect(remaining.length).toBe(initialCount - 1);
    });
  });
});
