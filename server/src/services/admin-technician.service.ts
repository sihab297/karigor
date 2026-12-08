import { isValidObjectId, type PipelineStage, type Types } from 'mongoose';
import { TechnicianProfileModel, type ApprovalStatus } from '../models/technician-profile.model';
import { UserModel, type UserDocument } from '../models/user.model';
import { AppError } from '../utils/app-error';
import { plainText } from '../utils/plain-text';
import type {
  ApprovalInput,
  TechnicianListQuery,
  TechnicianSort,
} from '../validators/admin.validators';

const USER_FIELDS = 'name phone email photoUrl status createdAt';

// the review cards are tall, so fewer to a page
export const TECHNICIAN_PAGE_SIZE = 10;

function withUser(profile: { toJSON(): unknown }, user: UserDocument) {
  return {
    ...(profile.toJSON() as Record<string, unknown>),
    userId: user.id,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      photoUrl: user.photoUrl ?? null,
      status: user.status,
      joinedAt: user.createdAt,
    },
  };
}

function orderFor(status: ApprovalStatus, sort?: TechnicianSort): Record<string, 1 | -1> {
  // the waiting list is first come, first served; decisions show the newest first
  const chosen = sort ?? (status === 'pending' ? 'oldest' : 'newest');
  if (chosen === 'name') return { 'user.name': 1, _id: 1 };
  if (chosen === 'experience') return { experienceYears: -1, 'user.name': 1, _id: 1 };
  const way = chosen === 'oldest' ? 1 : -1;
  // waiting technicians are dated by their last save, the others by the decision
  return status === 'pending'
    ? { updatedAt: way, _id: way }
    : { reviewedAt: way, updatedAt: way, _id: way };
}

type Row = Record<string, unknown> & { user: Record<string, unknown> };

export async function listTechnicians(query: TechnicianListQuery) {
  const { status, q, page } = query;
  const pattern = q ? plainText(q) : null;
  const search: PipelineStage[] = pattern
    ? [
        {
          $match: {
            $or: [
              { 'user.name': pattern },
              { 'user.phone': pattern },
              { areaName: pattern },
              { serviceIds: pattern },
            ],
          },
        },
      ]
    : [];

  const [[found], totals] = await Promise.all([
    TechnicianProfileModel.aggregate<{ rows: Row[]; total: { count: number }[] }>([
      { $match: { approvalStatus: status } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      // a profile whose account is gone has no user and drops out here
      { $unwind: '$user' },
      { $project: { 'user.passwordHash': 0 } },
      ...search,
      { $sort: orderFor(status, query.sort) },
      {
        $facet: {
          rows: [{ $skip: (page - 1) * TECHNICIAN_PAGE_SIZE }, { $limit: TECHNICIAN_PAGE_SIZE }],
          total: [{ $count: 'count' }],
        },
      },
    ]),
    TechnicianProfileModel.aggregate<{ _id: ApprovalStatus; count: number }>([
      { $group: { _id: '$approvalStatus', count: { $sum: 1 } } },
    ]),
  ]);

  // the tab counts are for everyone, not just the search
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const { _id, count } of totals) counts[_id] = count;

  return {
    technicians: (found?.rows ?? []).map(({ user, ...profile }) =>
      withUser(TechnicianProfileModel.hydrate(profile), UserModel.hydrate(user)),
    ),
    counts,
    total: found?.total[0]?.count ?? 0,
    page,
    pageSize: TECHNICIAN_PAGE_SIZE,
  };
}

export async function reviewTechnician(
  adminId: Types.ObjectId,
  technicianUserId: string,
  input: ApprovalInput,
) {
  const profile = isValidObjectId(technicianUserId)
    ? await TechnicianProfileModel.findOne({ userId: technicianUserId })
    : null;
  if (!profile) {
    throw new AppError(404, 'TECHNICIAN_NOT_FOUND', 'This technician has not filled in a profile.');
  }

  if (input.status === 'approved') {
    if (!profile.nidPhotoPublicId) {
      throw new AppError(
        409,
        'NID_REQUIRED',
        'You can approve only after the technician uploads their NID photo.',
      );
    }
    profile.approvalStatus = 'approved';
    profile.rejectionReason = undefined;
  } else {
    profile.approvalStatus = 'rejected';
    profile.rejectionReason = input.reason;
  }
  profile.reviewedAt = new Date();
  profile.reviewedBy = adminId;
  await profile.save();

  const saved = await profile.populate<{ userId: UserDocument }>('userId', USER_FIELDS);
  return withUser(saved, saved.userId);
}
