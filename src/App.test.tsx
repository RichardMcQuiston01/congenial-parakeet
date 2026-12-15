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

  it('shows the donate card and keeps it dismissed after reload', async () => {
    const { unmount } = render(<App />);
    const dismiss = await screen.findByRole('button', {
      name: /dismiss support message/i,
    });
    await userEvent.click(dismiss);
    expect(screen.queryByText(/support this project/i)).not.toBeInTheDocument();

    unmount();
    render(<App />);
    expect(screen.queryByText(/support this project/i)).not.toBeInTheDocument();
  });
});
