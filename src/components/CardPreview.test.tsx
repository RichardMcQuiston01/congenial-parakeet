import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { err, ok } from '../core/result';
import { requireTestFont } from '../test/fonts';
import { CardPreview, type FontLoader } from './CardPreview';

const testLoader: FontLoader = async (id, weight) =>
  ok(requireTestFont(id, weight));

describe('CardPreview', () => {
  it('draws the sample card and switches colors', async () => {
    render(<CardPreview fontLoader={testLoader} />);
    const card = await screen.findByRole('img', { name: /black anodized/i });
    expect(card.querySelectorAll('path').length).toBeGreaterThan(2);

    await userEvent.click(screen.getByRole('radio', { name: 'Gold' }));
    expect(
      screen.getByRole('img', { name: /gold anodized/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Gold' })).toBeChecked();
  });

  it('shows the load error', async () => {
    const failing: FontLoader = async () =>
      err('Could not load Arial: offline');
    render(<CardPreview fontLoader={failing} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load Arial: offline'
    );
  });
});
