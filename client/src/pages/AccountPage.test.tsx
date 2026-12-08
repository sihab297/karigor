import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { API_URL } from '../lib/api';
import { mockApi, renderAt, testUsers } from '../test/helpers';

type TestUser = (typeof testUsers)[keyof typeof testUsers];

const PHOTO = 'https://res.cloudinary.com/demo/image/upload/v2/karigor/avatars/u1.jpg';

function loggedInAs(user: TestUser | (TestUser & { photoUrl: string }), routes = {}) {
  localStorage.setItem('karigor.token', 'saved-token');
  return mockApi({ 'GET /auth/me': () => ({ body: { data: { user } } }), ...routes });
}

// the requests the page sent, e.g. sentTo(fetchMock, 'PATCH /users/me')
const sentTo = (fetchMock: ReturnType<typeof mockApi>, key: string) =>
  fetchMock.mock.calls.filter(
    ([url, init]) => `${init?.method ?? 'GET'} ${url.replace(API_URL, '')}` === key,
  );

// the two forms both have a Current password field, so look inside one card
const card = (name: string) => within(screen.getByRole('region', { name }));
const details = () => card('Name and phone');
const passwordCard = () => card('Password');

const headerPhoto = () => document.querySelector(`header img[src="${PHOTO}"]`);

describe('opening My account', () => {
  it.each([
    ['customer', testUsers.customer, '/request', 'What needs fixing?'],
    ['technician', testUsers.technician, '/tech/jobs', 'My jobs'],
    ['admin', testUsers.admin, '/admin', 'Dashboard'],
  ] as const)('a %s opens it from their name in the header', async (_, who, start, heading) => {
    loggedInAs(who);
    const user = userEvent.setup();
    renderAt(start);
    await screen.findByRole('heading', { name: heading });

    // the link reads "My account:" and then the name and role
    const link = screen.getByRole('link', { name: /^My account:/ });
    expect(link).toHaveTextContent(who.name);
    await user.click(link);

    expect(await screen.findByRole('heading', { name: 'My account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue(who.name);
    expect(screen.getByLabelText('Mobile number')).toHaveValue(who.phone);
    expect(document.title).toBe('My account · Karigor');
  });

  it('is in the phone menu too', async () => {
    loggedInAs(testUsers.customer);
    const user = userEvent.setup();
    renderAt('/bookings');
    await screen.findByRole('heading', { name: 'My bookings' });

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const menu = document.getElementById('mobile-menu')!;
    await user.click(within(menu).getByRole('link', { name: 'My account' }));

    expect(await screen.findByRole('heading', { name: 'My account' })).toBeInTheDocument();
  });

  it('points technicians to My profile for their work details', async () => {
    loggedInAs(testUsers.technician);
    renderAt('/account');

    await screen.findByRole('heading', { name: 'My account' });
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'My profile' }),
    ).toHaveAttribute('href', '/tech/profile');
  });

  it('sends logged-out visitors to log in', async () => {
    renderAt('/account');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});

describe('name and phone', () => {
  it('saves a new name and shows it in the header straight away', async () => {
    const fetchMock = loggedInAs(testUsers.customer, {
      'PATCH /users/me': (body: unknown) => ({
        body: { data: { user: { ...testUsers.customer, ...(body as object) } } },
      }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    await user.clear(screen.getByLabelText('Full name'));
    await user.type(screen.getByLabelText('Full name'), 'Nusrat Akter');
    expect(details().queryByLabelText('Current password')).not.toBeInTheDocument();
    await user.click(save);

    expect(await screen.findByText('Saved your changes.')).toBeInTheDocument();
    const [, init] = sentTo(fetchMock, 'PATCH /users/me')[0]!;
    expect(JSON.parse(init!.body as string)).toEqual({ name: 'Nusrat Akter' });
    expect(within(document.querySelector('header')!).getByText('Nusrat Akter')).toBeInTheDocument();
  });

  it('asks for the password before changing the phone number', async () => {
    const fetchMock = loggedInAs(testUsers.customer, {
      'PATCH /users/me': () => ({
        body: { data: { user: { ...testUsers.customer, phone: '01898765432' } } },
      }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    await user.clear(screen.getByLabelText('Mobile number'));
    await user.type(screen.getByLabelText('Mobile number'), '+880 1898-765432');
    await user.type(details().getByLabelText('Current password'), 'secret-pass-1');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('Saved. Log in with your new number from now on.'),
    ).toBeInTheDocument();
    const [, init] = sentTo(fetchMock, 'PATCH /users/me')[0]!;
    expect(JSON.parse(init!.body as string)).toEqual({
      phone: '+880 1898-765432',
      currentPassword: 'secret-pass-1',
    });
    expect(screen.getByLabelText('Mobile number')).toHaveValue('01898765432');
    expect(details().queryByLabelText('Current password')).not.toBeInTheDocument();
  });

  it('does not count the same number typed another way as a change', async () => {
    loggedInAs(testUsers.customer);
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    await user.clear(screen.getByLabelText('Mobile number'));
    await user.type(screen.getByLabelText('Mobile number'), '0180-000-0001');

    expect(details().queryByLabelText('Current password')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('shows the problem next to the field', async () => {
    loggedInAs(testUsers.customer, {
      'PATCH /users/me': () => ({
        status: 400,
        body: {
          error: {
            code: 'WRONG_PASSWORD',
            message: 'That password is not right',
            details: [{ field: 'currentPassword', message: 'That password is not right' }],
          },
        },
      }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    await user.clear(screen.getByLabelText('Mobile number'));
    await user.type(screen.getByLabelText('Mobile number'), '01898765432');
    await user.type(details().getByLabelText('Current password'), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('That password is not right')).toBeInTheDocument();
    expect(details().getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('profile photo', () => {
  const jpg = () => new File(['photo'], 'me.jpg', { type: 'image/jpeg' });

  it('uploads a photo and shows it in the header', async () => {
    const fetchMock = loggedInAs(testUsers.customer, {
      'PUT /users/me/photo': () => ({
        body: { data: { user: { ...testUsers.customer, photoUrl: PHOTO } } },
      }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });
    expect(headerPhoto()).toBeNull();

    await user.upload(screen.getByLabelText('Choose a profile photo'), jpg());

    expect(await screen.findByText('Photo saved.')).toBeInTheDocument();
    const [, init] = sentTo(fetchMock, 'PUT /users/me/photo')[0]!;
    expect((init!.body as FormData).get('photo')).toBeInstanceOf(File);
    expect(headerPhoto()).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Change photo' })).toBeInTheDocument();
  });

  it('refuses a file that is not a JPG or PNG without sending it', async () => {
    const fetchMock = loggedInAs(testUsers.customer);
    const user = userEvent.setup({ applyAccept: false });
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    await user.upload(
      screen.getByLabelText('Choose a profile photo'),
      new File(['gif'], 'me.gif', { type: 'image/gif' }),
    );

    expect(await screen.findByText('Use a JPG or PNG photo.')).toBeInTheDocument();
    expect(sentTo(fetchMock, 'PUT /users/me/photo')).toHaveLength(0);
  });

  it('shows the server message when the upload fails', async () => {
    loggedInAs(testUsers.customer, {
      'PUT /users/me/photo': () => ({
        status: 503,
        body: { error: { code: 'UPLOADS_NOT_SET_UP', message: 'Photo upload is not set up yet.' } },
      }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    await user.upload(screen.getByLabelText('Choose a profile photo'), jpg());

    expect(await screen.findByText('Photo upload is not set up yet.')).toBeInTheDocument();
  });

  it('removes the photo', async () => {
    loggedInAs(
      { ...testUsers.technician, photoUrl: PHOTO },
      {
        'DELETE /users/me/photo': () => ({ body: { data: { user: testUsers.technician } } }),
      },
    );
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });
    await waitFor(() => expect(headerPhoto()).not.toBeNull());

    await user.click(screen.getByRole('button', { name: 'Remove photo' }));

    expect(await screen.findByText('Photo removed.')).toBeInTheDocument();
    expect(headerPhoto()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload a photo' })).toBeInTheDocument();
  });
});

describe('password', () => {
  it('changes the password and clears the form', async () => {
    const fetchMock = loggedInAs(testUsers.admin, {
      'PUT /users/me/password': () => ({ body: { data: { user: testUsers.admin } } }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    const change = passwordCard().getByRole('button', { name: 'Change password' });
    expect(change).toBeDisabled();
    await user.type(passwordCard().getByLabelText('Current password'), 'old-secret-1');
    await user.type(passwordCard().getByLabelText('New password'), 'new-secret-2');
    await user.click(change);

    expect(
      await screen.findByText('Password changed. Use the new one the next time you log in.'),
    ).toBeInTheDocument();
    const [, init] = sentTo(fetchMock, 'PUT /users/me/password')[0]!;
    expect(JSON.parse(init!.body as string)).toEqual({
      currentPassword: 'old-secret-1',
      newPassword: 'new-secret-2',
    });
    expect(passwordCard().getByLabelText('Current password')).toHaveValue('');
    expect(passwordCard().getByLabelText('New password')).toHaveValue('');
  });

  it('shows a wrong current password next to the field', async () => {
    loggedInAs(testUsers.technician, {
      'PUT /users/me/password': () => ({
        status: 400,
        body: {
          error: {
            code: 'WRONG_PASSWORD',
            message: 'That password is not right',
            details: [{ field: 'currentPassword', message: 'That password is not right' }],
          },
        },
      }),
    });
    const user = userEvent.setup();
    renderAt('/account');
    await screen.findByRole('heading', { name: 'My account' });

    await user.type(passwordCard().getByLabelText('Current password'), 'wrong-pass');
    await user.type(passwordCard().getByLabelText('New password'), 'new-secret-2');
    await user.click(passwordCard().getByRole('button', { name: 'Change password' }));

    expect(await passwordCard().findByText('That password is not right')).toBeInTheDocument();
    expect(passwordCard().getByLabelText('Current password')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    // nothing is cleared, so the person can fix it
    expect(passwordCard().getByLabelText('New password')).toHaveValue('new-secret-2');
  });
});
