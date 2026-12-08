import { useState } from 'react';
import { initials } from '../lib/names';

interface AvatarProps {
  name: string;
  photoUrl?: string | null;
  // size, colours and font; the same classes are used for the photo and the letters
  className: string;
}

// a person's photo, or their initials when there is no photo or it fails to load
export function Avatar({ name, photoUrl, className }: AvatarProps) {
  const [broken, setBroken] = useState(false);

  if (photoUrl && !broken) {
    return (
      <img
        src={photoUrl}
        alt=""
        aria-hidden="true"
        loading="lazy"
        onError={() => setBroken(true)}
        className={`${className} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} grid shrink-0 place-items-center rounded-full`}
    >
      {initials(name)}
    </span>
  );
}
