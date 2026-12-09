import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  MOTION_DURATION,
  MOTION_EASE,
  isReducedMotionPreferred,
} from '../motion/motionTokens';
import { JalnetraMotionConfig, MotionPage } from '../motion/MotionPrimitives';
import { PreferencesProvider, usePreferences } from '../context/PreferencesContext';
import { ToastProvider, useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';
import Modal from '../components/ui/Modal';

describe('Phase M1 Global Motion System & UI Primitives', () => {
  it('defines calibrated motion durations, editorial curves, and reduced-motion detection', () => {
    expect(MOTION_DURATION.micro).toBeLessThan(MOTION_DURATION.fast);
    expect(MOTION_DURATION.fast).toBeLessThan(MOTION_DURATION.base);
    expect(MOTION_DURATION.base).toBeLessThan(MOTION_DURATION.slow);
    expect(MOTION_EASE.editorial).toEqual([0.22, 1, 0.36, 1]);
    expect(isReducedMotionPreferred(true)).toBe(true);
  });

  it('prevents clicks and sets aria-busy when Button is loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Syncing Data
      </Button>
    );

    const btn = screen.getByRole('button', { name: /syncing data/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('animates Tabs active indicator and updates aria-selected cleanly', async () => {
    const user = userEvent.setup();
    function TabHarness() {
      const [active, setActive] = useState('gw');
      return (
        <Tabs
          activeTab={active}
          onChange={setActive}
          tabs={[
            { key: 'gw', label: 'Groundwater', count: 33 },
            { key: 'wq', label: 'Water Quality', count: 77 },
          ]}
        />
      );
    }

    render(
      <PreferencesProvider>
        <JalnetraMotionConfig>
          <TabHarness />
        </JalnetraMotionConfig>
      </PreferencesProvider>
    );

    const gwTab = screen.getByRole('tab', { name: /groundwater/i });
    const wqTab = screen.getByRole('tab', { name: /water quality/i });
    expect(gwTab).toHaveAttribute('aria-selected', 'true');
    await user.click(wqTab);
    expect(wqTab).toHaveAttribute('aria-selected', 'true');
    expect(gwTab).toHaveAttribute('aria-selected', 'false');
  });

  it('opens and closes animated Modal on Escape and renders Toast notifications smoothly', async () => {
    const user = userEvent.setup();
    function OverlayHarness() {
      const [open, setOpen] = useState(false);
      const { pushToast } = useToast();
      const { updatePref } = usePreferences();

      return (
        <MotionPage>
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          <button
            type="button"
            onClick={() => pushToast({ title: 'Layer synced', tone: 'success', duration: 0 })}
          >
            Trigger Toast
          </button>
          <button type="button" onClick={() => updatePref('reducedMotion', true)}>
            Enable Reduced Motion
          </button>
          <Modal open={open} onClose={() => setOpen(false)} title="GIS Provenance Inspector">
            <p>Verified Chennai CGWB station metadata.</p>
          </Modal>
        </MotionPage>
      );
    }

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <PreferencesProvider>
          <JalnetraMotionConfig>
            <ToastProvider>
              <OverlayHarness />
            </ToastProvider>
          </JalnetraMotionConfig>
        </PreferencesProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /open dialog/i }));
    expect(await screen.findByRole('dialog', { name: /gis provenance inspector/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /gis provenance inspector/i })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /trigger toast/i }));
    expect(await screen.findByText('Layer synced')).toBeInTheDocument();

    // Toggling reduced motion stays responsive and renders cleanly
    await user.click(screen.getByRole('button', { name: /enable reduced motion/i }));
    await user.click(screen.getByRole('button', { name: /dismiss notification/i }));
    await waitFor(() => {
      expect(screen.queryByText('Layer synced')).not.toBeInTheDocument();
    });
  });
});
