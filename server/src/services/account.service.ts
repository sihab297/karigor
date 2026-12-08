import { UserModel, type UserDocument } from '../models/user.model';
import { AppError } from '../utils/app-error';
import { hashPassword, verifyPassword } from '../utils/password';
import type { AccountInput, PasswordChangeInput } from '../validators/account.validators';
import { deleteAvatar, uploadAvatar } from './avatar-storage';

const phoneTaken = () =>
  new AppError(409, 'PHONE_TAKEN', 'Another account already uses this phone number.', [
    { field: 'phone', message: 'Another account already uses this phone number' },
  ]);

function passwordProblem(code: string, message: string) {
  return new AppError(400, code, message, [{ field: 'currentPassword', message }]);
}

// returns the user with the password hash, ready to save a new one
async function checkCurrentPassword(user: UserDocument, currentPassword: string) {
  const withHash = await UserModel.findById(user._id).select('+passwordHash');
  if (!withHash || !(await verifyPassword(currentPassword, withHash.passwordHash))) {
    throw passwordProblem('WRONG_PASSWORD', 'That password is not right');
  }
  return withHash;
}

// the phone number is what people log in with, so changing it needs the password
async function checkPhoneChange(user: UserDocument, phone: string, currentPassword?: string) {
  if (!currentPassword) {
    throw passwordProblem(
      'PASSWORD_NEEDED',
      'Enter your current password to change your phone number',
    );
  }
  await checkCurrentPassword(user, currentPassword);
  if (await UserModel.exists({ phone, _id: { $ne: user._id } })) throw phoneTaken();
}

export async function updateAccount(user: UserDocument, input: AccountInput) {
  const newPhone = input.phone !== undefined && input.phone !== user.phone ? input.phone : null;
  if (newPhone) await checkPhoneChange(user, newPhone, input.currentPassword);

  if (input.name !== undefined) user.name = input.name;
  if (newPhone) user.phone = newPhone;
  try {
    await user.save();
  } catch (error) {
    // someone else took the number at the same moment
    if ((error as { code?: number }).code === 11000) throw phoneTaken();
    throw error;
  }
  return user;
}

export async function changePassword(user: UserDocument, input: PasswordChangeInput) {
  const withHash = await checkCurrentPassword(user, input.currentPassword);
  if (input.newPassword === input.currentPassword) {
    throw new AppError(400, 'SAME_PASSWORD', 'Choose a password different from the current one', [
      { field: 'newPassword', message: 'Choose a password different from the current one' },
    ]);
  }
  withHash.passwordHash = await hashPassword(input.newPassword);
  await withHash.save();
  return withHash;
}

export async function saveAccountPhoto(user: UserDocument, photo: Buffer) {
  user.photoUrl = await uploadAvatar(photo, user.id as string);
  await user.save();
  return user;
}

export async function removeAccountPhoto(user: UserDocument) {
  if (user.photoUrl) {
    // the Cloudinary copy goes too; if that fails, the photo still leaves the account
    await deleteAvatar(user.id as string).catch(() => undefined);
  }
  user.photoUrl = undefined;
  await user.save();
  return user;
}
