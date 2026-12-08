import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { formErrorsFrom, noErrors, type FormErrors } from '../../lib/form-errors';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { PasswordField } from '../PasswordField';

export function AccountPassword() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>(noErrors);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors(noErrors);
    setNote('');
    setSaving(true);
    try {
      await api('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } });
      setCurrentPassword('');
      setNewPassword('');
      setNote('Password changed. Use the new one the next time you log in.');
    } catch (error) {
      setErrors(formErrorsFrom(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="password-title"
      className="grid gap-4 rounded-box border border-line bg-white p-5"
    >
      <div>
        <h2 id="password-title" className="text-2xl font-bold">
          Password
        </h2>
        <p className="text-muted">You need your current password to set a new one.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        {errors.message && <Alert>{errors.message}</Alert>}
        <PasswordField
          label="Current password"
          name="currentPassword"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          error={errors.fields.currentPassword}
        />
        <PasswordField
          label="New password"
          name="newPassword"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          error={errors.fields.newPassword}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={saving} disabled={!currentPassword || !newPassword}>
            {saving ? 'Changing…' : 'Change password'}
          </Button>
          <p role="status" className="text-sm font-medium text-pond">
            {note}
          </p>
        </div>
      </form>
    </section>
  );
}
