import { ImageUp, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { Role, User } from '../../auth/types';
import { api, ApiError } from '../../lib/api';
import { Avatar } from '../Avatar';
import { Button } from '../Button';

const MAX_BYTES = 5 * 1024 * 1024;

const whoSees: Record<Role, string> = {
  customer: 'Karigors you book see this photo next to your name.',
  technician: 'Customers see this photo on your karigor card and your public profile.',
  admin: 'Shown next to your name at the top of every page.',
};

interface AccountPhotoProps {
  user: User;
  onSaved: (user: User) => void;
}

export function AccountPhoto({ user, onSaved }: AccountPhotoProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');

  async function send(kind: 'upload' | 'remove', request: () => Promise<{ user: User }>) {
    setProblem('');
    setNote('');
    setBusy(kind);
    try {
      const data = await request();
      onSaved(data.user);
      setNote(kind === 'upload' ? 'Photo saved.' : 'Photo removed.');
    } catch (error) {
      setProblem(
        error instanceof ApiError ? error.message : 'Something went wrong. Please try again.',
      );
    } finally {
      setBusy(null);
    }
  }

  function handleChoose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setNote('');
    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      setProblem('Use a JPG or PNG photo.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setProblem('The photo must be 5 MB or smaller.');
      return;
    }
    const body = new FormData();
    body.append('photo', file);
    void send('upload', () => api<{ user: User }>('/users/me/photo', { method: 'PUT', body }));
  }

  function handleRemove() {
    void send('remove', () => api<{ user: User }>('/users/me/photo', { method: 'DELETE' }));
  }

  return (
    <section
      aria-labelledby="photo-title"
      className="grid gap-4 rounded-box border border-line bg-white p-5"
    >
      <div>
        <h2 id="photo-title" className="text-2xl font-bold">
          Profile photo
        </h2>
        <p className="text-muted">{whoSees[user.role]}</p>
      </div>

      <div className="flex items-center gap-4 sm:gap-5">
        {/* a new link starts fresh, even if the old photo failed to load */}
        <Avatar
          key={user.photoUrl ?? 'none'}
          name={user.name}
          photoUrl={user.photoUrl}
          className="size-20 bg-turmeric-soft text-2xl font-bold sm:size-24 sm:text-3xl"
        />
        <div className="grid min-w-0 flex-1 gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            onChange={handleChoose}
            aria-label="Choose a profile photo"
            tabIndex={-1}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={busy === 'upload'}
              disabled={busy !== null}
              onClick={() => inputRef.current?.click()}
            >
              {busy !== 'upload' && <ImageUp size={18} aria-hidden="true" />}
              {busy === 'upload' ? 'Uploading…' : user.photoUrl ? 'Change photo' : 'Upload a photo'}
            </Button>
            {user.photoUrl && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={busy !== null}
                className="inline-flex h-10 items-center gap-2 rounded-box px-3 text-sm font-semibold text-alert hover:bg-alert-soft disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Trash2 size={18} aria-hidden="true" />
                {busy === 'remove' ? 'Removing…' : 'Remove photo'}
              </button>
            )}
          </div>
          <p className="text-sm text-muted">
            JPG or PNG, up to 5 MB. A clear photo of your face works best.
          </p>
          <p
            role="status"
            className={`text-sm font-medium ${problem ? 'text-alert' : 'text-pond'}`}
          >
            {problem || note}
          </p>
        </div>
      </div>
    </section>
  );
}
