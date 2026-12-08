import { Link } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { AccountDetails } from '../components/account/AccountDetails';
import { AccountPassword } from '../components/account/AccountPassword';
import { AccountPhoto } from '../components/account/AccountPhoto';
import { useDocumentTitle } from '../lib/use-document-title';

// every role changes their own name, phone number, photo and password here
export default function AccountPage() {
  useDocumentTitle('My account');
  const { user, updateUser } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div className="grid gap-1">
        <h1 className="text-4xl font-extrabold">My account</h1>
        <p className="text-muted">
          Your name, phone number, photo and password.
          {user.role === 'technician' && (
            <>
              {' '}
              Your services, area and working hours are on{' '}
              <Link
                to="/tech/profile"
                className="font-semibold text-pond underline underline-offset-2"
              >
                My profile
              </Link>
              .
            </>
          )}
        </p>
      </div>
      <AccountPhoto user={user} onSaved={updateUser} />
      <AccountDetails user={user} onSaved={updateUser} />
      <AccountPassword />
    </div>
  );
}
