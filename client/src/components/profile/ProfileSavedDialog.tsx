import { CircleCheck, Hourglass, IdCard } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { TechnicianProfile } from '../../pages/technician/profile-types';
import { Button } from '../Button';
import { Modal } from '../Modal';

// what happens next depends on where the technician is in the approval
function nextStep(profile: TechnicianProfile) {
  if (profile.approvalStatus === 'approved') {
    return {
      title: 'Profile saved',
      text: `Your changes are live. Customers near ${profile.areaName} see your new details now.`,
      icon: CircleCheck,
      needsNid: false,
    };
  }
  if (!profile.hasNidPhoto) {
    return {
      title: 'Details saved',
      text: 'One more step: add a clear photo of the front of your NID and save again. The admin can approve you only after that.',
      icon: IdCard,
      needsNid: true,
    };
  }
  return {
    title: 'Profile sent for approval',
    text: "Thank you! The Karigor admin will check your details and NID photo. You'll start getting job requests once you're approved.",
    icon: Hourglass,
    needsNid: false,
  };
}

export function ProfileSavedDialog({
  profile,
  onClose,
  onAddNid,
}: {
  profile: TechnicianProfile;
  onClose: () => void;
  onAddNid: () => void;
}) {
  const navigate = useNavigate();
  const { title, text, icon: Icon, needsNid } = nextStep(profile);

  return (
    <Modal title={title} onClose={onClose}>
      <div className="grid justify-items-center gap-3 py-2 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-pond-soft text-pond">
          <Icon size={34} aria-hidden="true" />
        </span>
        <p className="max-w-md text-lg">{text}</p>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {needsNid ? (
          <>
            <Button type="button" variant="secondary" onClick={onClose}>
              Later
            </Button>
            <Button type="button" onClick={onAddNid}>
              Add my NID photo
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="secondary" onClick={onClose}>
              Stay on my profile
            </Button>
            <Button type="button" onClick={() => navigate('/tech/jobs')}>
              Go to my jobs
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
