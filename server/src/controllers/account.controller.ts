import type { RequestHandler } from 'express';
import {
  changePassword,
  removeAccountPhoto,
  saveAccountPhoto,
  updateAccount,
} from '../services/account.service';
import { AppError } from '../utils/app-error';
import { detectImageType } from '../utils/image-type';
import { accountSchema, passwordChangeSchema } from '../validators/account.validators';

export const updateMe: RequestHandler = async (req, res) => {
  const user = await updateAccount(req.user!, accountSchema.parse(req.body ?? {}));
  res.json({ data: { user } });
};

export const changeMyPassword: RequestHandler = async (req, res) => {
  const user = await changePassword(req.user!, passwordChangeSchema.parse(req.body ?? {}));
  res.json({ data: { user } });
};

export const uploadMyPhoto: RequestHandler = async (req, res) => {
  if (!req.file) throw new AppError(400, 'NO_PHOTO', 'Choose a photo of yourself.');
  if (!detectImageType(req.file.buffer)) {
    throw new AppError(400, 'WRONG_FILE_TYPE', 'Use a JPG or PNG photo.');
  }
  const user = await saveAccountPhoto(req.user!, req.file.buffer);
  res.json({ data: { user } });
};

export const removeMyPhoto: RequestHandler = async (req, res) => {
  const user = await removeAccountPhoto(req.user!);
  res.json({ data: { user } });
};
