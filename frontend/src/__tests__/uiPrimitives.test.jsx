import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Select from '../components/ui/Select';
import Tabs from '../components/ui/Tabs';
import DataTable from '../components/ui/DataTable';
import { PreferencesProvider } from '../context/PreferencesContext';
import { ToastProvider } from '../context/ToastContext';
import SettingsPage from '../pages/SettingsPage';

describe('Design System UI primitives', () => {
  it('opens custom Select listbox and invokes onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select
        label="Module"
        value="all"
        onChange={onChange}
        options={[
          { value: 'all', label: 'All Modules' },
          { value: 'groundwater', label: 'Groundwater', meta: 'm bgl' },
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: /module/i }));
    await user.click(screen.getByRole('button', { name: /groundwater/i }));
    expect(onChange).toHaveBeenCalledWith('groundwater');
  });

  it('switches Tabs cleanly', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Tabs
        activeTab="one"
        onChange={onChange}
        tabs={[
          { key: 'one', label: 'Tab One', count: 2 },
          { key: 'two', label: 'Tab Two' },
        ]}
      />
    );

    await user.click(screen.getByRole('tab', { name: /tab two/i }));
    expect(onChange).toHaveBeenCalledWith('two');
  });

  it('sorts DataTable columns and toggles Settings preferences', async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        columns={[
          { key: 'name', label: 'Zone', sortable: true },
          { key: 'val', label: 'Depth', sortable: true },
        ]}
        rows={[
          { id: '1', name: 'Zone B', val: 12 },
          { id: '2', name: 'Zone A', val: 8 },
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: /zone/i }));
    const cells = screen.getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('Zone A');

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <PreferencesProvider>
          <ToastProvider>
            <SettingsPage />
          </ToastProvider>
        </PreferencesProvider>
      </MemoryRouter>
    );

    const motionCheckbox = screen.getByRole('checkbox', { name: /reduce interface motion/i });
    expect(motionCheckbox).not.toBeChecked();
    await user.click(motionCheckbox);
    expect(motionCheckbox).toBeChecked();
  });
});
