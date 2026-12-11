import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';

const dataRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1); // minus header

describe('<App />', () => {
  it('virtualizes: renders a few dozen DOM rows for thousands of results', async () => {
    render(<App initialSize={10_000} />);
    expect(await screen.findByRole('table')).toHaveAttribute('aria-rowcount', '10000');
    expect(dataRows().length).toBeLessThan(40);
  });

  it('renders every row when virtualization is turned off', async () => {
    const user = userEvent.setup();
    render(<App initialSize={10_000} />);
    await user.click(screen.getByLabelText('Virtualization'));
    expect(dataRows()).toHaveLength(10_000);
  });

  it('filters by search text', async () => {
    const user = userEvent.setup();
    render(<App initialSize={10_000} />);
    await user.type(screen.getByLabelText('Search'), 'Wizz');
    const rows = dataRows();
    expect(rows.length).toBeGreaterThan(0);
    rows.forEach((r) => expect(r).toHaveTextContent('Wizz Air'));
  });

  it('falls back to the main thread when Web Workers are unavailable', () => {
    render(<App initialSize={1_000} />);
    expect(screen.getByLabelText('Web Worker')).toBeDisabled();
    expect(screen.getByText('Query (main thread)')).toBeInTheDocument();
  });
});
