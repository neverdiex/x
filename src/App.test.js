import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the application heading', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 1, name: /electron app/i })
    ).toBeInTheDocument();
  });

  it('renders the loading message', () => {
    render(<App />);
    expect(screen.getByText(/loading application/i)).toBeInTheDocument();
  });

  it('renders the App container element', () => {
    const { container } = render(<App />);
    expect(container.querySelector('.App')).toBeInTheDocument();
    expect(container.querySelector('.App-header')).toBeInTheDocument();
  });
});
