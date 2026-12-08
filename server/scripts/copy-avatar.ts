import { cloudinaryClient } from '../src/services/cloudinary';
import { demoAvatarUrl, type DemoPerson } from '../src/seed/demo-data';

// part of every demo picture link, so a later run can tell its own accounts apart
export const DEMO_PHOTO = '/karigor/avatars/demo-';

// Cloudinary fetches the picture from DiceBear and keeps its own copy
export async function copyAvatar(person: DemoPerson, index: number) {
  try {
    const result = await cloudinaryClient().uploader.upload(demoAvatarUrl(person, index), {
      public_id: `karigor/avatars/demo-${person.phone}`,
      resource_type: 'image',
      overwrite: true,
      invalidate: true,
    });
    return result.secure_url;
  } catch {
    console.warn(`  No photo for ${person.name}; the app will show initials.`);
    return undefined;
  }
}
