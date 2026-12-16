import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the title and all workflow steps', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 2, name: /preview/i });
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /business card generator/i,
      })
    ).toBeInTheDocument();
    for (const name of [
      /choose a template/i,
      /enter your details/i,
      /download/i,
      /preview/i,
    ]) {
      expect(
        screen.getByRole('heading', { level: 2, name })
      ).toBeInTheDocument();
    }
  });

  it('expands and minimizes the donate card, and hides it for good', async () => {
    const { unmount } = render(<App />);
    // jsdom has no matchMedia, so the card starts collapsed.
    const open = await screen.findByRole('button', {
      name: /support this project/i,
    });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(open);
    expect(
      screen.getByRole('link', { name: /support on ko-fi/i })
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /minimize support message/i })
    );
    await userEvent.click(
      await screen.findByRole('button', { name: /hide support message/i })
    );
    expect(screen.queryByText(/support this project/i)).not.toBeInTheDocument();

    unmount();
    render(<App />);
    expect(screen.queryByText(/support this project/i)).not.toBeInTheDocument();
  });
});
