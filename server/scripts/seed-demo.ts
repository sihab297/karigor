// Adds demo karigors and customers around Daffodil Smart City (DIU): npm run seed:demo -w server
// Run "npm run seed -w server" first so the services exist.
// Safe to run again: the demo people are matched by phone and put back to their starting state.
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDb } from '../src/config/db';
import { env } from '../src/config/env';
import areas from '../src/data/areas.json' with { type: 'json' };
import { ServiceModel } from '../src/models/service.model';
import { TechnicianProfileModel } from '../src/models/technician-profile.model';
import { UserModel, type UserDocument } from '../src/models/user.model';
import { cloudinaryClient } from '../src/services/cloudinary';
import { uploadNidPhoto } from '../src/services/nid-storage';
import {
  DEMO_CUSTOMERS,
  DEMO_KARIGORS,
  DEMO_NO_NID,
  DEMO_SIGNED_UP,
  DEMO_WORKING_DAYS,
  demoAvatarUrl,
  demoSkills,
  demoSpot,
  sampleIdCardSvg,
  type DemoKarigor,
  type DemoPerson,
} from '../src/seed/demo-data';
import { upsertUser } from '../src/seed/seed';
import { TEST_TECHNICIANS } from '../src/seed/seed-data';
import { hashPassword } from '../src/utils/password';

const MISSING = 'is missing in server/.env (see .env.example)';
const demoEnv = z.object({
  TEST_USER_PASSWORD: z.string({ error: MISSING }).min(8, 'must be at least 8 characters'),
});

// Cloudinary fetches the picture from DiceBear and keeps its own copy
async function copyAvatar(person: DemoPerson, index: number) {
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

const DEMO_PHOTO = '/karigor/avatars/demo-';

// stop if a demo phone number already belongs to someone else (earlier demo runs are fine)
async function checkPhonesAreFree() {
  const wanted = [
    ...DEMO_CUSTOMERS.map((p) => ({ ...p, role: 'customer' })),
    ...[...DEMO_KARIGORS, ...DEMO_NO_NID, ...DEMO_SIGNED_UP].map((p) => ({
      ...p,
      role: 'technician',
    })),
  ];
  const taken = await UserModel.find({ phone: { $in: wanted.map((p) => p.phone) } });
  const clashes = taken.filter((user) => {
    const demo = wanted.find((p) => p.phone === user.phone);
    const earlierDemo = user.role === demo?.role && user.photoUrl?.includes(DEMO_PHOTO);
    return demo && !earlierDemo && (demo.name !== user.name || demo.role !== user.role);
  });
  if (clashes.length > 0) {
    const list = clashes.map((u) => `${u.phone} (${u.name})`).join(', ');
    throw new Error(`These phone numbers already belong to other accounts: ${list}`);
  }
}

async function main() {
  const parsed = demoEnv.safeParse(process.env);
  if (!parsed.success) {
    for (const issue of parsed.error.issues)
      console.error(`${issue.path.join('.')} ${issue.message}`);
    process.exit(1);
  }

  await connectDb(env.MONGODB_URI);
  try {
    const neededServices = [
      ...new Set([...DEMO_KARIGORS, ...DEMO_NO_NID].flatMap((k) => k.serviceIds)),
    ];
    const services = await ServiceModel.find({ _id: { $in: neededServices } });
    if (services.length !== neededServices.length) {
      throw new Error('Some services are missing. Run "npm run seed -w server" first.');
    }
    const skillsOf = new Map(services.map((s) => [s.id as string, s.skills.map((k) => k.id)]));

    await checkPhonesAreFree();
    const passwordHash = await hashPassword(parsed.data.TEST_USER_PASSWORD);
    const admin = await UserModel.findOne({ role: 'admin' });

    // the admin gets a face too, if they have none yet
    if (admin && !admin.photoUrl) {
      const photoUrl = await copyAvatar({ name: admin.name, phone: admin.phone }, 40);
      if (photoUrl) await UserModel.updateOne({ _id: admin._id }, { photoUrl });
    }

    const rows: Record<string, string>[] = [];

    for (const [index, person] of DEMO_CUSTOMERS.entries()) {
      const photoUrl = await copyAvatar(person, 30 + index);
      await upsertUser({ ...person, role: 'customer', passwordHash, photoUrl });
      rows.push({ role: 'customer', name: person.name, phone: person.phone });
    }

    // withNid false: the profile is filled in, but the NID photo is still missing
    async function seedKarigor(person: DemoKarigor, index: number, withNid: boolean) {
      const area = areas.find((a) => a.name === person.area);
      if (!area) throw new Error(`Unknown area: ${person.area}`);

      const photoUrl = await copyAvatar(person, index);
      const user = await upsertUser({
        name: person.name,
        phone: person.phone,
        role: 'technician',
        passwordHash,
        photoUrl,
      });
      const nidPhotoPublicId = withNid
        ? await uploadNidPhoto(Buffer.from(sampleIdCardSvg(person, index)), user.id as string)
        : undefined;
      const spot = demoSpot(area, index);
      const profile = {
        userId: user._id,
        serviceIds: person.serviceIds,
        skillIds: demoSkills(
          person.serviceIds.map((id) => skillsOf.get(id) ?? []),
          index,
        ),
        areaName: area.name,
        location: { type: 'Point', coordinates: [spot.lng, spot.lat] },
        serviceRadiusKm: person.radiusKm,
        workingDays: DEMO_WORKING_DAYS,
        workingHours: person.hours,
        experienceYears: person.experienceYears,
        acceptingJobs: true,
        ...(nidPhotoPublicId ? { nidPhotoPublicId } : {}),
        approvalStatus: person.approved ? 'approved' : 'pending',
        ratingAvg: person.ratingAvg,
        ratingCount: person.ratingCount,
        jobsDone: Object.fromEntries(person.serviceIds.map((id, i) => [id, person.jobs[i] ?? 0])),
      };
      await new TechnicianProfileModel(profile).validate();
      const unset = {
        rejectionReason: 1,
        ...(person.approved ? {} : { reviewedAt: 1, reviewedBy: 1 }),
        ...(withNid ? {} : { nidPhotoPublicId: 1 }),
      };
      await TechnicianProfileModel.updateOne(
        { userId: user._id },
        {
          $set: person.approved
            ? { ...profile, reviewedAt: new Date(), reviewedBy: admin?._id }
            : profile,
          $unset: unset,
        },
        { upsert: true, runValidators: true },
      );
      rows.push({
        role: 'karigor',
        name: person.name,
        phone: person.phone,
        services: person.serviceIds.join(', '),
        area: area.name,
        status: person.approved ? 'approved' : withNid ? 'waiting' : 'needs NID',
      });
    }

    for (const [index, person] of DEMO_KARIGORS.entries()) {
      await seedKarigor(person, index, true);
    }
    for (const [index, person] of DEMO_NO_NID.entries()) {
      await seedKarigor(person, 60 + index, false);
    }

    // only signed up: no profile yet, so they start from the empty profile page
    for (const [index, person] of DEMO_SIGNED_UP.entries()) {
      const photoUrl = await copyAvatar(person, 70 + index);
      const user = await upsertUser({ ...person, role: 'technician', passwordHash, photoUrl });
      await TechnicianProfileModel.deleteOne({ userId: user._id });
      rows.push({ role: 'karigor', name: person.name, phone: person.phone, status: 'no profile' });
    }

    // the older test karigors waiting for approval get a sample ID card too,
    // so every card on the admin's waiting list can be opened
    const waitingTests = await TechnicianProfileModel.find({
      approvalStatus: 'pending',
      nidPhotoPublicId: { $exists: false },
    }).populate<{ userId: UserDocument }>('userId', 'name phone');
    const testPhones = new Set(TEST_TECHNICIANS.map((t) => t.phone));
    for (const [index, profile] of waitingTests.entries()) {
      const user = profile.userId;
      if (!user || !testPhones.has(user.phone)) continue;
      const nidPhotoPublicId = await uploadNidPhoto(
        Buffer.from(sampleIdCardSvg({ name: user.name, phone: user.phone }, 50 + index)),
        user.id as string,
      );
      await TechnicianProfileModel.updateOne({ _id: profile._id }, { nidPhotoPublicId });
      rows.push({ role: 'karigor', name: user.name, phone: user.phone, status: 'waiting' });
    }

    console.log('\nDemo data is ready:');
    console.table(rows);
    console.log('Password for every demo account: TEST_USER_PASSWORD in server/.env');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
