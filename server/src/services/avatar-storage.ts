import { deleteImage, uploadPublicImage } from './cloudinary';

// one photo per person: a new upload replaces the old one
const avatarId = (userId: string) => `karigor/avatars/${userId}`;

export function uploadAvatar(photo: Buffer, userId: string): Promise<string> {
  return uploadPublicImage(photo, avatarId(userId));
}

export function deleteAvatar(userId: string): Promise<void> {
  return deleteImage(avatarId(userId));
}
