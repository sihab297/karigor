import { useState, type FormEvent } from 'react';
import type { User } from '../../auth/types';
import { api } from '../../lib/api';
import { formErrorsFrom, noErrors, type FormErrors } from '../../lib/form-errors';
import { normalizeBdPhone } from '../../lib/phone';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { PasswordField } from '../PasswordField';
import { TextField } from '../TextField';

interface AccountDetailsProps {
  user: User;
  onSaved: (user: User) => void;
}

export function AccountDetails({ user, onSaved }: AccountDetailsProps) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>(noErrors);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');

  const nameChanged = name.trim() !== user.name;
  const phoneChanged = normalizeBdPhone(phone) !== user.phone;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors(noErrors);
    setNote('');
    setSaving(true);
    try {
      const data = await api<{ user: User }>('/users/me', {
        method: 'PATCH',
        body: {
          ...(nameChanged && { name }),
          ...(phoneChanged && { phone, currentPassword: password }),
        },
      });
      onSaved(data.user);
      setName(data.user.name);
      setPhone(data.user.phone);
      setPassword('');
      setNote(
        phoneChanged ? 'Saved. Log in with your new number from now on.' : 'Saved your changes.',
      );
    } catch (error) {
      setErrors(formErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="details-title"
      className="grid gap-4 rounded-box border border-line bg-white p-5"
    >
      <div>
        <h2 id="details-title" className="text-2xl font-bold">
          Name and phone
        </h2>
        <p className="text-muted">You log in with this phone number.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        {errors.message && <Alert>{errors.message}</Alert>}
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.fields.name}
        />
        <TextField
          label="Mobile number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="01712345678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.fields.phone}
        />
        {phoneChanged && (
          <PasswordField
            label="Current password"
            name="currentPassword"
            autoComplete="current-password"
            hint="Needed to change the number you log in with."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.fields.currentPassword}
          />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={saving} disabled={!nameChanged && !phoneChanged}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
          <p role="status" className="text-sm font-medium text-pond">
            {note}
          </p>
        </div>
      </form>
    </section>
  );
}
