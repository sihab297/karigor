import { describe, expect, it } from 'vitest';
import areas from '../../src/data/areas.json' with { type: 'json' };
import services from '../../src/data/services.json' with { type: 'json' };
import { UserModel } from '../../src/models/user.model';
import {
  DEMO_CUSTOMERS,
  DEMO_KARIGORS,
  DEMO_NO_NID,
  DEMO_SIGNED_UP,
  DIU,
  demoAvatarUrl,
  demoSkills,
  demoSpot,
  sampleIdCardSvg,
} from '../../src/seed/demo-data';
import { DEMO_HISTORY_CUSTOMERS } from '../../src/seed/demo-history';
import { BD_PHONE_REGEX } from '../../src/utils/phone';

// straight-line distance, good enough for a few km
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = (a.lat - b.lat) * 111.32;
  const dLng = (a.lng - b.lng) * 111.32 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

describe('demo data near DIU', () => {
  const people = [
    ...DEMO_CUSTOMERS,
    ...DEMO_HISTORY_CUSTOMERS,
    ...DEMO_KARIGORS,
    ...DEMO_NO_NID,
    ...DEMO_SIGNED_UP,
  ];

  it('uses valid, unique phone numbers that do not clash with the test accounts', () => {
    const phones = people.map((p) => p.phone);
    expect(new Set(phones).size).toBe(phones.length);
    for (const phone of phones) {
      expect(phone).toMatch(BD_PHONE_REGEX);
      expect(phone).not.toMatch(/^0170000|^0180000/);
    }
  });

  it('puts every karigor in a known area', () => {
    const names = new Set(areas.map((a) => a.name));
    for (const karigor of [...DEMO_KARIGORS, ...DEMO_NO_NID]) expect(names).toContain(karigor.area);
    expect(areas).toContainEqual(DIU);
  });

  it('has three approved karigors and one waiting for every service, all within 5 km of DIU', () => {
    for (const service of services) {
      const offering = DEMO_KARIGORS.filter((k) => k.serviceIds.includes(service.id));
      const approved = offering.filter((k) => k.approved);
      expect(approved.length, service.id).toBeGreaterThanOrEqual(3);
      expect(
        offering.some((k) => !k.approved),
        service.id,
      ).toBe(true);
    }
    for (const [index, karigor] of DEMO_KARIGORS.entries()) {
      const area = areas.find((a) => a.name === karigor.area)!;
      expect(km(demoSpot(area, index), DIU), karigor.name).toBeLessThan(5);
      expect(karigor.jobs).toHaveLength(karigor.serviceIds.length);
    }
  });

  it('has karigors who still need to send the NID photo or fill in the profile', () => {
    expect(DEMO_NO_NID.length).toBeGreaterThanOrEqual(3);
    for (const karigor of DEMO_NO_NID) {
      expect(karigor.approved, karigor.name).toBe(false);
      expect(karigor.jobs).toHaveLength(karigor.serviceIds.length);
    }
    expect(DEMO_SIGNED_UP.length).toBeGreaterThanOrEqual(1);
  });

  it('gives each karigor real skills from their services', () => {
    const plumbing = services.find((s) => s.id === 'plumber')!.skills.map((s) => s.id);
    expect(demoSkills([plumbing], 0)).toEqual(plumbing);
    expect(demoSkills([plumbing], 2)).toEqual(plumbing.slice(1));
  });

  it('asks DiceBear for a scarf for women and a beard style for men', () => {
    const woman = new URL(
      demoAvatarUrl({ name: 'Rina Akter', phone: '01710000022', woman: true }, 0),
    );
    const man = new URL(demoAvatarUrl({ name: 'Abdul Karim', phone: '01710000001' }, 0));
    expect(woman.hostname).toBe('api.dicebear.com');
    expect(woman.searchParams.get('top')).toBe('hijab');
    expect(man.searchParams.get('facialHair')).toBe('beardLight');
    // the seed is not the person's name or phone
    expect(man.searchParams.get('seed')).toBe('demo-0');
  });

  it('marks the ID card as a sample and escapes the name', () => {
    const svg = sampleIdCardSvg({ name: 'A <b> & "C"', phone: '01710000099' }, 3);
    expect(svg).toContain('SAMPLE ID CARD');
    expect(svg).toContain('Not a real document');
    expect(svg).toContain('A &#60;b&#62; &#38; &#34;C&#34;');
    expect(svg).not.toContain('<b>');
  });
});

describe('user photo link', () => {
  it('must be an https link', async () => {
    const base = { name: 'Rafiq Ahmed', phone: '01810000001', passwordHash: 'x', role: 'customer' };
    await expect(
      new UserModel({ ...base, photoUrl: 'https://res.cloudinary.com/x/a.png' }).validate(),
    ).resolves.toBeUndefined();
    await expect(
      new UserModel({ ...base, photoUrl: 'javascript:alert(1)' }).validate(),
    ).rejects.toThrow(/https/);
  });
});
