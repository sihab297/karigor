import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the photo when there is one', () => {
    const { container } = render(
      <Avatar
        name="Abdul Karim"
        photoUrl="https://res.cloudinary.com/x/a.png"
        className="size-12"
      />,
    );
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/x/a.png',
    );
    expect(screen.queryByText('AK')).not.toBeInTheDocument();
  });

  it('shows the initials when there is no photo', () => {
    render(<Avatar name="Abdul Karim" className="size-12" />);
    expect(screen.getByText('AK')).toBeInTheDocument();
  });

  it('falls back to the initials when the photo does not load', () => {
    const { container } = render(
      <Avatar
        name="Rina Akter"
        photoUrl="https://res.cloudinary.com/x/gone.png"
        className="size-12"
      />,
    );
    fireEvent.error(container.querySelector('img')!);
    expect(screen.getByText('RA')).toBeInTheDocument();
  });
});
