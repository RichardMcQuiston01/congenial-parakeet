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
  it('offers every template and switches the preview', async () => {
    render(<Workspace fontLoader={testLoader} />);
    const before = (await findCard()).innerHTML;
    for (const name of [
      /modern split/i,
      /logo badge/i,
      /monogram minimal/i,
      /qr contact/i,
    ]) {
      expect(screen.getByRole('radio', { name })).toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole('radio', { name: /modern split/i }));
    await waitFor(async () =>
      expect((await findCard()).innerHTML).not.toBe(before)
    );
  });

  it('lets the QR Contact card hold the website only', async () => {
    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    expect(screen.queryByRole('radio', { name: /website only/i })).toBeNull();
    await userEvent.click(screen.getByRole('radio', { name: /qr contact/i }));
    expect(screen.getByRole('radio', { name: /contact card/i })).toBeChecked();
    const before = (await findCard()).innerHTML;
    await userEvent.click(screen.getByRole('radio', { name: /website only/i }));
    await waitFor(async () =>
      expect((await findCard()).innerHTML).not.toBe(before)
    );
  });

  it('imports an SVG logo on the Logo Badge card and can remove it', async () => {
    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await userEvent.click(screen.getByRole('radio', { name: /logo badge/i }));
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">' +
      '<rect width="10" height="10"/><text>Hi</text></svg>';
    await userEvent.upload(
      screen.getByLabelText(/logo \(svg/i),
      new File([svg], 'logo.svg', { type: 'image/svg+xml' })
    );
    expect(await screen.findByText('Using logo.svg.')).toBeInTheDocument();
    expect(screen.getByText(/text/i, { selector: 'li' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /remove logo/i }));
    expect(screen.queryByText('Using logo.svg.')).toBeNull();
  });

  it('shows an error for a file that is not an SVG', async () => {
    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await userEvent.click(screen.getByRole('radio', { name: /logo badge/i }));
    await userEvent.upload(
      screen.getByLabelText(/logo \(svg/i),
      new File(['not svg'], 'logo.svg', { type: 'image/svg+xml' })
    );
    expect(
      await screen.findByText(/./, { selector: 'p.text-red-800' })
    ).toBeInTheDocument();
  });
  it('restores the form, template and logo after a reload', async () => {
    const { unmount } = render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await userEvent.click(screen.getByRole('radio', { name: /logo badge/i }));
    const name = screen.getByLabelText(/full name/i);
    await userEvent.clear(name);
    await userEvent.type(name, 'Ada Lovelace');
    await userEvent.upload(
      screen.getByLabelText(/logo \(svg/i),
      new File(
        [
          '<svg xmlns="http://www.w3.org/2000/svg"><rect width="4" height="4"/></svg>',
        ],
        'mark.svg',
        { type: 'image/svg+xml' }
      )
    );
    await screen.findByText('Using mark.svg.');
    unmount();

    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    expect(screen.getByRole('radio', { name: /logo badge/i })).toBeChecked();
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Ada Lovelace');
    expect(screen.getByText('Using mark.svg.')).toBeInTheDocument();
  });

  it('starts over with the sample card', async () => {
    render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await userEvent.click(screen.getByRole('radio', { name: /qr contact/i }));
    await userEvent.clear(screen.getByLabelText(/full name/i));
    await userEvent.click(screen.getByRole('button', { name: /start over/i }));
    expect(
      screen.getByRole('radio', { name: /classic centered/i })
    ).toBeChecked();
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Jane Doe');
  });

  it('shows a thumbnail for every template', async () => {
    const { container } = render(<Workspace fontLoader={testLoader} />);
    await findCard();
    await waitFor(() =>
      expect(
        container.querySelectorAll('fieldset [aria-hidden="true"] svg')
      ).toHaveLength(5)
    );
  });
});
