import { render, screen } from '@testing-library/react';
import App from './App';

test('renders app container', () => {
  render(<App />);
  const titleElement = screen.getByText(/Supply Chain/i);
  expect(titleElement).toBeInTheDocument();
});
