import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { err, ok } from '../core/result';
import type { FontLoader } from '../hooks/useTemplateFonts';
import { requireTestFont } from '../test/fonts';
import { Workspace } from './Workspace';

const testLoader: FontLoader = async (id, weight) =>
  ok(requireTestFont(id, weight));

async function findCard(): Promise<HTMLElement> {
  return screen.findByRole('img', { name: /business card preview/i });
}

describe('Workspace', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders the sample card from the default fields', async () => {
    render(<Workspace fontLoader={testLoader} />);
    const card = await findCard();
    expect(card.querySelectorAll('path').length).toBeGreaterThan(5);
    expect(
      screen.getByRole('radio', { name: /classic centered/i })
    ).toBeChecked();
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Jane Doe');
  });

  it('updates the preview as the user types', async () => {
    render(<Workspace fontLoader={testLoader} />);
    const before = (await findCard()).innerHTML;
    const title = screen.getByLabelText(/job title/i);
    await userEvent.clear(title);
    await userEvent.type(title, 'Owner');
    await waitFor(() =>
      expect(screen.getByRole('img', { name: /preview/i }).innerHTML).not.toBe(
        before
      )
    );
  });

  it('asks for a name and disables download when it is blank', async () => {
    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await userEvent.clear(screen.getByLabelText(/full name/i));
    expect(screen.getByText('Full name is required.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter the required field: Full name.'
    );
    for (const name of [
      /^svg$/i,
      /\.xs/i,
      /\.lbrn2/i,
      /^dxf$/i,
      /download all/i,
    ]) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  });

  it('reloads fonts when the font changes', async () => {
    const loader = vi.fn(testLoader);
    render(<Workspace fontLoader={loader} />);
    await findCard();
    await userEvent.selectOptions(screen.getByLabelText('Font'), 'courier');
    await findCard();
    expect(loader).toHaveBeenCalledWith('courier', 'regular');
    expect(loader).toHaveBeenCalledWith('courier', 'bold');
  });

  it('shows font load errors', async () => {
    render(
      <Workspace
        fontLoader={async () => err('Could not load Arial: offline')}
      />
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load Arial: offline'
    );
  });

  it('downloads an SVG named after the person', async () => {
    const createObjectURL = vi.fn(() => 'blob:card');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL, revokeObjectURL })
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe(
          'business-card-classic-centered-jane-doe.svg'
        );
      });

    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await userEvent.click(screen.getByLabelText(/cut outline/i));
    await userEvent.click(screen.getByRole('button', { name: /^svg$/i }));

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    const blob = (createObjectURL.mock.calls[0] as unknown as [Blob])[0];
    const svg = await blob.text();
    expect(svg).toContain('width="88.9mm"');
    expect(svg).toContain('<g id="cut"');
  });
});
