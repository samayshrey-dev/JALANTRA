import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DarkVeil from '../components/effects/DarkVeil';
import BlobCursor from '../components/effects/BlobCursor';
import BranchedMenu from '../components/navigation/BranchedMenu';

describe('Cinematic effects & BranchedMenu', () => {
  it('renders DarkVeil canvas cleanly without WebGL errors in JSDOM', () => {
    const { container } = render(<DarkVeil color="#1677FF" intro mouseInteraction />);
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
  });

  it('mounts BlobCursor cleanly without crashing when WebGL is unavailable in JSDOM', () => {
    const { container } = render(<BlobCursor color="#62B6C9" material="chrome" size={140} />);
    expect(container.querySelector('.blob-cursor')).toBeInTheDocument();
  });

  it('expands/collapses groups and fires onSelect in BranchedMenu', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <BranchedMenu
        items={[
          {
            label: 'OVERVIEW',
            children: [{ value: '/dashboard', label: 'Dashboard' }],
          },
          {
            label: 'SYSTEM',
            children: [{ value: '/settings', label: 'Settings' }],
          },
        ]}
        defaultOpen={[0]}
        defaultActive="/dashboard"
        onSelect={onSelect}
      />
    );

    const systemToggle = screen.getByRole('button', { name: /system/i });
    expect(systemToggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(systemToggle);
    expect(systemToggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('treeitem', { name: /settings/i }));
    expect(onSelect).toHaveBeenCalledWith('/settings', expect.objectContaining({ label: 'Settings' }));
  });
});
