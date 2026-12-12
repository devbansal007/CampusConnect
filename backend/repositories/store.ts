import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { usingMongo } from '../config/db.ts';
import { env } from '../config/env.ts';
import { SEED_EVENTS } from '../config/seed.ts';
import { UserModel } from '../models/User.ts';
import { EventModel } from '../models/Event.ts';
import { RegistrationModel } from '../models/Registration.ts';
import { AnnouncementModel } from '../models/Announcement.ts';
import { computeAvailableSeats, isRegistrationOpen } from '../utils/validation.ts';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  department: string;
  academicYear: string;
  role: 'student' | 'admin';
  createdAt: string;
}

interface StoredUser extends PublicUser {
  passwordHash: string;
  resetTokenHash?: string;
  resetTokenExpires?: string;
}

export interface EventRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  posterUrl: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  registrationDeadline: string;
  maxParticipants: number;
  registeredCount: number;
  availableSeats: number;
  organizer: string;
  isFree: boolean;
  price: number;
  featured: boolean;
  rules: string[];
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface RegistrationRecord {
  id: string;
  studentId: string;
  eventId: string;
  registrationDate: string;
  status: 'confirmed' | 'cancelled';
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  eventId: string | null;
  eventTitle?: string | null;
  createdBy: string;
  createdByName?: string;
  publishedAt: string;
}

interface LocalDbData {
  users: StoredUser[];
  events: Omit<EventRecord, 'availableSeats'>[];
  registrations: RegistrationRecord[];
  announcements: Omit<AnnouncementRecord, 'eventTitle' | 'createdByName'>[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'campusconnect.json');

let lockChain: Promise<void> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = lockChain.then(fn, fn);
  lockChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readLocalDb(): Promise<LocalDbData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw) as LocalDbData;
  } catch {
    return { users: [], events: [], registrations: [], announcements: [] };
  }
}

async function writeLocalDb(data: LocalDbData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, DATA_FILE);
}

function toPublicUser(u: any): PublicUser {
  return {
    id: String(u._id || u.id),
    name: u.name,
    email: u.email,
    rollNumber: u.rollNumber,
    department: u.department,
    academicYear: u.academicYear,
    role: u.role,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
  };
}

function toEventRecord(e: any): EventRecord {
  const maxParticipants = Number(e.maxParticipants);
  const registeredCount = Number(e.registeredCount || 0);
  return {
    id: String(e._id || e.id),
    title: e.title,
    description: e.description,
    category: e.category,
    posterUrl: e.posterUrl,
    date: e.date instanceof Date ? e.date.toISOString().slice(0, 10) : String(e.date).slice(0, 10),
    startTime: e.startTime,
    endTime: e.endTime,
    venue: e.venue,
    registrationDeadline:
      e.registrationDeadline instanceof Date
        ? e.registrationDeadline.toISOString().slice(0, 10)
        : String(e.registrationDeadline).slice(0, 10),
    maxParticipants,
    registeredCount,
    availableSeats: computeAvailableSeats(maxParticipants, registeredCount),
    organizer: e.organizer,
    isFree: Boolean(e.isFree),
    price: Number(e.price || 0),
    featured: Boolean(e.featured),
    rules: Array.isArray(e.rules) ? e.rules : [],
    status: e.status,
    createdAt: e.createdAt instanceof Date ? e.createdAt.toISOString() : String(e.createdAt),
  };
}

export class StoreError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const demoStudentHash = await bcrypt.hash('Student@123', 10);
  const adminHash = env.adminSeedPasscode
    ? await bcrypt.hash(env.adminSeedPasscode, 10)
    : null;

  if (usingMongo()) {
    const userCount = await UserModel.countDocuments();
    let studentDoc: any;
    if (userCount === 0) {
      studentDoc = await UserModel.create({
        name: 'Aarav Sharma',
        email: 'aarav.sharma@campusconnect.edu',
        passwordHash: demoStudentHash,
        rollNumber: 'CS2024042',
        department: 'Computer Science',
        academicYear: '3rd Year',
        role: 'student',
      });
      if (adminHash) {
        await UserModel.create({
          name: 'Campus Events Director',
          email: 'admin@campusconnect.edu',
          passwordHash: adminHash,
          rollNumber: 'ADMIN001',
          department: 'Student Affairs',
          academicYear: 'Faculty',
          role: 'admin',
        });
      }
    } else {
      studentDoc = await UserModel.findOne({ role: 'student' });
      if (adminHash) {
        const existingAdmin = await UserModel.findOne({ role: 'admin' });
        if (!existingAdmin) {
          await UserModel.create({
            name: 'Campus Events Director',
            email: 'admin@campusconnect.edu',
            passwordHash: adminHash,
            rollNumber: 'ADMIN001',
            department: 'Student Affairs',
            academicYear: 'Faculty',
            role: 'admin',
          });
        }
      }
    }

    const eventCount = await EventModel.countDocuments();
    if (eventCount === 0) {
      const createdEvents = await EventModel.insertMany(
        SEED_EVENTS.map((ev) => ({
          ...ev,
          date: new Date(ev.date),
          registrationDeadline: new Date(ev.registrationDeadline),
        }))
      );
      if (studentDoc && createdEvents[0]) {
        await RegistrationModel.create({
          studentId: studentDoc._id,
          eventId: createdEvents[0]._id,
          status: 'confirmed',
        });
      }
      const authorId = studentDoc?._id || createdEvents[0]?._id;
      if (authorId) {
        await AnnouncementModel.insertMany([
          {
            title: 'Horizon Hack 2026 Hardware Kits Ready for Pickup',
            message:
              'Registered teams can pick up microcontroller kits and NFC check-in badges at the North Atrium desk starting Friday at 08:30.',
            eventId: createdEvents[0]?._id || null,
            createdBy: authorId,
          },
          {
            title: 'Solstice Amphitheater Gate & Seating Advisory',
            message:
              'Gates open 45 minutes prior to the twilight showcase. Keep your CampusConnect pass handy for rapid QR check-in.',
            eventId: createdEvents[2]?._id || null,
            createdBy: authorId,
          },
          {
            title: 'Spring Semester Event Submissions Open for Clubs',
            message:
              'Student societies planning workshops or seminars for next month can submit venue requests via the Student Affairs Office.',
            eventId: null,
            createdBy: authorId,
          },
        ]);
      }
    }
    return;
  }

  await withLock(async () => {
    const db = await readLocalDb();
    let changed = false;

    if (db.users.length === 0) {
      const now = new Date().toISOString();
      db.users.push({
        id: crypto.randomUUID(),
        name: 'Aarav Sharma',
        email: 'aarav.sharma@campusconnect.edu',
        passwordHash: demoStudentHash,
        rollNumber: 'CS2024042',
        department: 'Computer Science',
        academicYear: '3rd Year',
        role: 'student',
        createdAt: now,
      });
      if (adminHash) {
        db.users.push({
          id: crypto.randomUUID(),
          name: 'Campus Events Director',
          email: 'admin@campusconnect.edu',
          passwordHash: adminHash,
          rollNumber: 'ADMIN001',
          department: 'Student Affairs',
          academicYear: 'Faculty',
          role: 'admin',
          createdAt: now,
        });
      }
      changed = true;
    } else if (adminHash && !db.users.some((u) => u.role === 'admin')) {
      db.users.push({
        id: crypto.randomUUID(),
        name: 'Campus Events Director',
        email: 'admin@campusconnect.edu',
        passwordHash: adminHash,
        rollNumber: 'ADMIN001',
        department: 'Student Affairs',
        academicYear: 'Faculty',
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
      changed = true;
    }

    if (db.events.length === 0) {
      const now = new Date().toISOString();
      for (const spec of SEED_EVENTS) {
        db.events.push({
          id: crypto.randomUUID(),
          ...spec,
          createdAt: now,
        });
      }
      const firstStudent = db.users.find((u) => u.role === 'student');
      if (firstStudent && db.events[0]) {
        db.registrations.push({
          id: crypto.randomUUID(),
          studentId: firstStudent.id,
          eventId: db.events[0].id,
          registrationDate: now,
          status: 'confirmed',
        });
      }
      const authorId = firstStudent?.id || db.users[0]?.id || 'system';
      db.announcements.push(
        {
          id: crypto.randomUUID(),
          title: 'Horizon Hack 2026 Hardware Kits Ready for Pickup',
          message:
            'Registered teams can pick up microcontroller kits and NFC check-in badges at the North Atrium desk starting Friday at 08:30.',
          eventId: db.events[0]?.id || null,
          createdBy: authorId,
          publishedAt: now,
        },
        {
          id: crypto.randomUUID(),
          title: 'Solstice Amphitheater Gate & Seating Advisory',
          message:
            'Gates open 45 minutes prior to the twilight showcase. Keep your CampusConnect pass handy for rapid QR check-in.',
          eventId: db.events[2]?.id || null,
          createdBy: authorId,
          publishedAt: new Date(Date.now() - 3600_000).toISOString(),
        },
        {
          id: crypto.randomUUID(),
          title: 'Spring Semester Event Submissions Open for Clubs',
          message:
            'Student societies planning workshops or seminars for next month can submit venue requests via the Student Affairs Office.',
          eventId: null,
          createdBy: authorId,
          publishedAt: new Date(Date.now() - 86400_000).toISOString(),
        }
      );
      changed = true;
    }

    if (changed) {
      await writeLocalDb(db);
    }
  });
}

export async function isAdminClaimed(): Promise<boolean> {
  if (usingMongo()) {
    const count = await UserModel.countDocuments({ role: 'admin' });
    return count > 0;
  }
  const db = await readLocalDb();
  return db.users.some((u) => u.role === 'admin');
}

export async function claimInitialAdmin(input: {
  name: string;
  email: string;
  password: string;
}): Promise<PublicUser> {
  if (env.adminSeedPasscode) {
    throw new StoreError(403, 'Admin account is already managed via server environment configuration.');
  }
  const passwordHash = await bcrypt.hash(input.password, 10);

  if (usingMongo()) {
    const existing = await UserModel.findOne({ role: 'admin' });
    if (existing) throw new StoreError(409, 'Admin account has already been claimed.');
    const duplicate = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (duplicate) throw new StoreError(409, 'Email is already in use.');

    const created = await UserModel.create({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      rollNumber: 'ADMIN001',
      department: 'Administration',
      academicYear: 'Faculty',
      role: 'admin',
    });
    return toPublicUser(created);
  }

  return withLock(async () => {
    const db = await readLocalDb();
    if (db.users.some((u) => u.role === 'admin')) {
      throw new StoreError(409, 'Admin account has already been claimed.');
    }
    if (db.users.some((u) => u.email === input.email.toLowerCase())) {
      throw new StoreError(409, 'Email is already in use.');
    }
    const adminUser: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      rollNumber: 'ADMIN001',
      department: 'Administration',
      academicYear: 'Faculty',
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    await writeLocalDb(db);
    return toPublicUser(adminUser);
  });
}

export async function createStudentUser(input: {
  name: string;
  email: string;
  password: string;
  rollNumber: string;
  department: string;
  academicYear: string;
}): Promise<PublicUser> {
  const passwordHash = await bcrypt.hash(input.password, 10);

  if (usingMongo()) {
    const existing = await UserModel.findOne({
      $or: [{ email: input.email.toLowerCase() }, { rollNumber: input.rollNumber.toUpperCase() }],
    });
    if (existing) {
      throw new StoreError(409, 'An account with this email or roll number already exists.');
    }
    const doc = await UserModel.create({
      ...input,
      email: input.email.toLowerCase(),
      rollNumber: input.rollNumber.toUpperCase(),
      passwordHash,
      role: 'student',
    });
    return toPublicUser(doc);
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const emailLower = input.email.toLowerCase();
    const rollUpper = input.rollNumber.toUpperCase();
    if (db.users.some((u) => u.email === emailLower || u.rollNumber === rollUpper)) {
      throw new StoreError(409, 'An account with this email or roll number already exists.');
    }
    const user: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name,
      email: emailLower,
      passwordHash,
      rollNumber: rollUpper,
      department: input.department,
      academicYear: input.academicYear,
      role: 'student',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    await writeLocalDb(db);
    return toPublicUser(user);
  });
}

export async function verifyUserCredentials(email: string, password: string): Promise<PublicUser | null> {
  const emailLower = email.toLowerCase().trim();
  if (usingMongo()) {
    const user = await UserModel.findOne({ email: emailLower });
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    return ok ? toPublicUser(user) : null;
  }
  const db = await readLocalDb();
  const user = db.users.find((u) => u.email === emailLower);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? toPublicUser(user) : null;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  if (usingMongo()) {
    const user = await UserModel.findById(id).lean();
    return user ? toPublicUser(user) : null;
  }
  const db = await readLocalDb();
  const user = db.users.find((u) => u.id === id);
  return user ? toPublicUser(user) : null;
}

export async function updateUserProfile(
  userId: string,
  updates: { name?: string; department?: string; academicYear?: string }
): Promise<PublicUser> {
  if (usingMongo()) {
    const user = await UserModel.findByIdAndUpdate(
      userId,
      {
        ...(updates.name ? { name: updates.name } : {}),
        ...(updates.department ? { department: updates.department } : {}),
        ...(updates.academicYear ? { academicYear: updates.academicYear } : {}),
      },
      { new: true }
    );
    if (!user) throw new StoreError(404, 'User not found.');
    return toPublicUser(user);
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new StoreError(404, 'User not found.');
    if (updates.name) user.name = updates.name;
    if (updates.department) user.department = updates.department;
    if (updates.academicYear) user.academicYear = updates.academicYear;
    await writeLocalDb(db);
    return toPublicUser(user);
  });
}

export async function createPasswordResetToken(email: string): Promise<{ token: string; user: PublicUser } | null> {
  const emailLower = email.toLowerCase().trim();
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expires = new Date(Date.now() + 30 * 60_000);

  if (usingMongo()) {
    const user = await UserModel.findOneAndUpdate(
      { email: emailLower },
      { resetTokenHash: tokenHash, resetTokenExpires: expires },
      { new: true }
    );
    if (!user) return null;
    return { token: rawToken, user: toPublicUser(user) };
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const user = db.users.find((u) => u.email === emailLower);
    if (!user) return null;
    user.resetTokenHash = tokenHash;
    user.resetTokenExpires = expires.toISOString();
    await writeLocalDb(db);
    return { token: rawToken, user: toPublicUser(user) };
  });
}

export async function resetPasswordWithToken(rawToken: string, newPassword: string): Promise<boolean> {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const passwordHash = await bcrypt.hash(newPassword, 10);

  if (usingMongo()) {
    const user = await UserModel.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    });
    if (!user) return false;
    user.passwordHash = passwordHash;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();
    return true;
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const now = Date.now();
    const user = db.users.find(
      (u) => u.resetTokenHash === tokenHash && u.resetTokenExpires && new Date(u.resetTokenExpires).getTime() > now
    );
    if (!user) return false;
    user.passwordHash = passwordHash;
    delete user.resetTokenHash;
    delete user.resetTokenExpires;
    await writeLocalDb(db);
    return true;
  });
}

export interface EventListQuery {
  search?: string;
  category?: string;
  availability?: string;
  pricing?: string;
  dateFilter?: string;
  featured?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function listEvents(query: EventListQuery): Promise<{
  events: EventRecord[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(query.limit || 12)));

  let allEvents: EventRecord[];
  if (usingMongo()) {
    const docs = await EventModel.find().lean();
    allEvents = docs.map(toEventRecord);
  } else {
    const db = await readLocalDb();
    allEvents = db.events.map(toEventRecord);
  }

  let filtered = allEvents;
  if (query.search && query.search.trim()) {
    const q = query.search.trim().toLowerCase();
    filtered = filtered.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.organizer.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
    );
  }
  if (query.category && query.category !== 'All') {
    filtered = filtered.filter((ev) => ev.category === query.category);
  }
  if (query.availability === 'open') {
    filtered = filtered.filter((ev) => isRegistrationOpen(ev).open);
  } else if (query.availability === 'full') {
    filtered = filtered.filter((ev) => ev.availableSeats <= 0);
  }
  if (query.pricing === 'free') {
    filtered = filtered.filter((ev) => ev.isFree);
  } else if (query.pricing === 'paid') {
    filtered = filtered.filter((ev) => !ev.isFree);
  }
  if (query.featured === 'true') {
    filtered = filtered.filter((ev) => ev.featured);
  }
  if (query.dateFilter) {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    if (query.dateFilter === 'week') {
      const nextWeek = new Date(now.getTime() + 7 * 86400_000).toISOString().slice(0, 10);
      filtered = filtered.filter((ev) => ev.date >= todayStr && ev.date <= nextWeek);
    } else if (query.dateFilter === 'month') {
      const nextMonth = new Date(now.getTime() + 30 * 86400_000).toISOString().slice(0, 10);
      filtered = filtered.filter((ev) => ev.date >= todayStr && ev.date <= nextMonth);
    }
  }

  filtered.sort((a, b) => {
    if (query.sort === 'seats') return b.availableSeats - a.availableSeats;
    if (query.sort === 'popular') return b.registeredCount - a.registeredCount;
    return a.date.localeCompare(b.date);
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit);

  return { events: paginated, total, page, totalPages };
}

export async function getEventById(id: string): Promise<EventRecord | null> {
  if (usingMongo()) {
    try {
      const doc = await EventModel.findById(id).lean();
      return doc ? toEventRecord(doc) : null;
    } catch {
      return null;
    }
  }
  const db = await readLocalDb();
  const ev = db.events.find((e) => e.id === id);
  return ev ? toEventRecord(ev) : null;
}

export async function createEvent(input: Omit<EventRecord, 'id' | 'registeredCount' | 'availableSeats' | 'createdAt'>): Promise<EventRecord> {
  if (usingMongo()) {
    const doc = await EventModel.create({
      ...input,
      date: new Date(input.date),
      registrationDeadline: new Date(input.registrationDeadline),
      registeredCount: 0,
    });
    return toEventRecord(doc);
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const record = {
      id: crypto.randomUUID(),
      ...input,
      registeredCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.events.push(record);
    await writeLocalDb(db);
    return toEventRecord(record);
  });
}

export async function updateEvent(
  id: string,
  input: Partial<Omit<EventRecord, 'id' | 'registeredCount' | 'availableSeats' | 'createdAt'>>
): Promise<EventRecord | null> {
  if (usingMongo()) {
    const payload: any = { ...input };
    if (input.date) payload.date = new Date(input.date);
    if (input.registrationDeadline) payload.registrationDeadline = new Date(input.registrationDeadline);
    const updated = await EventModel.findByIdAndUpdate(id, payload, { new: true });
    return updated ? toEventRecord(updated) : null;
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const ev = db.events.find((e) => e.id === id);
    if (!ev) return null;
    Object.assign(ev, input);
    await writeLocalDb(db);
    return toEventRecord(ev);
  });
}

export async function deleteEvent(id: string): Promise<boolean> {
  if (usingMongo()) {
    const deleted = await EventModel.findByIdAndDelete(id);
    if (!deleted) return false;
    await RegistrationModel.deleteMany({ eventId: id });
    await AnnouncementModel.deleteMany({ eventId: id });
    return true;
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const idx = db.events.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    db.events.splice(idx, 1);
    db.registrations = db.registrations.filter((r) => r.eventId !== id);
    db.announcements = db.announcements.filter((a) => a.eventId !== id);
    await writeLocalDb(db);
    return true;
  });
}

export async function registerStudentForEvent(
  studentId: string,
  eventId: string
): Promise<{ registration: RegistrationRecord; event: EventRecord; student: PublicUser }> {
  if (usingMongo()) {
    const student = await UserModel.findById(studentId);
    if (!student) throw new StoreError(404, 'Student account not found.');

    const existing = await RegistrationModel.findOne({ studentId, eventId });
    if (existing && existing.status === 'confirmed') {
      throw new StoreError(409, 'You are already registered for this event.');
    }

    const updatedEvent = await EventModel.findOneAndUpdate(
      {
        _id: eventId,
        status: { $in: ['upcoming', 'ongoing'] },
        registrationDeadline: { $gte: new Date() },
        $expr: { $lt: ['$registeredCount', '$maxParticipants'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      const checkEv = await EventModel.findById(eventId);
      if (!checkEv) throw new StoreError(404, 'Event not found.');
      const check = isRegistrationOpen(toEventRecord(checkEv));
      throw new StoreError(409, check.reason || 'Registration is not open for this event.');
    }

    try {
      let regDoc: any;
      if (existing) {
        existing.status = 'confirmed';
        existing.registrationDate = new Date();
        regDoc = await existing.save();
      } else {
        regDoc = await RegistrationModel.create({
          studentId,
          eventId,
          status: 'confirmed',
        });
      }
      return {
        registration: {
          id: String(regDoc._id),
          studentId: String(regDoc.studentId),
          eventId: String(regDoc.eventId),
          registrationDate: regDoc.registrationDate.toISOString(),
          status: regDoc.status,
        },
        event: toEventRecord(updatedEvent),
        student: toPublicUser(student),
      };
    } catch (err) {
      await EventModel.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
      throw err;
    }
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const student = db.users.find((u) => u.id === studentId);
    if (!student) throw new StoreError(404, 'Student account not found.');
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) throw new StoreError(404, 'Event not found.');

    const existing = db.registrations.find((r) => r.studentId === studentId && r.eventId === eventId);
    if (existing && existing.status === 'confirmed') {
      throw new StoreError(409, 'You are already registered for this event.');
    }

    const check = isRegistrationOpen(ev);
    if (!check.open) {
      throw new StoreError(409, check.reason || 'Registration is closed.');
    }

    ev.registeredCount += 1;
    let reg: RegistrationRecord;
    if (existing) {
      existing.status = 'confirmed';
      existing.registrationDate = new Date().toISOString();
      reg = existing;
    } else {
      reg = {
        id: crypto.randomUUID(),
        studentId,
        eventId,
        registrationDate: new Date().toISOString(),
        status: 'confirmed',
      };
      db.registrations.push(reg);
    }

    await writeLocalDb(db);
    return {
      registration: reg,
      event: toEventRecord(ev),
      student: toPublicUser(student),
    };
  });
}

export async function listMyRegistrations(studentId: string): Promise<Array<RegistrationRecord & { event: EventRecord | null }>> {
  if (usingMongo()) {
    const regs = await RegistrationModel.find({ studentId }).sort({ registrationDate: -1 }).lean();
    const eventIds = regs.map((r: any) => r.eventId);
    const events = await EventModel.find({ _id: { $in: eventIds } }).lean();
    const eventMap = new Map(events.map((e: any) => [String(e._id), toEventRecord(e)]));
    return regs.map((r: any) => ({
      id: String(r._id),
      studentId: String(r.studentId),
      eventId: String(r.eventId),
      registrationDate: r.registrationDate instanceof Date ? r.registrationDate.toISOString() : String(r.registrationDate),
      status: r.status,
      event: eventMap.get(String(r.eventId)) || null,
    }));
  }

  const db = await readLocalDb();
  return db.registrations
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
    .map((r) => {
      const ev = db.events.find((e) => e.id === r.eventId);
      return { ...r, event: ev ? toEventRecord(ev) : null };
    });
}

export async function listRegistrationsByEvent(eventId: string) {
  if (usingMongo()) {
    const regs = await RegistrationModel.find({ eventId }).sort({ registrationDate: -1 }).lean();
    const studentIds = regs.map((r: any) => r.studentId);
    const students = await UserModel.find({ _id: { $in: studentIds } }).lean();
    const studentMap = new Map(students.map((s: any) => [String(s._id), toPublicUser(s)]));
    return regs.map((r: any) => ({
      id: String(r._id),
      studentId: String(r.studentId),
      eventId: String(r.eventId),
      registrationDate: r.registrationDate instanceof Date ? r.registrationDate.toISOString() : String(r.registrationDate),
      status: r.status,
      student: studentMap.get(String(r.studentId)) || null,
    }));
  }

  const db = await readLocalDb();
  return db.registrations
    .filter((r) => r.eventId === eventId)
    .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
    .map((r) => {
      const student = db.users.find((u) => u.id === r.studentId);
      return { ...r, student: student ? toPublicUser(student) : null };
    });
}

export async function cancelRegistration(
  registrationId: string,
  actorId: string,
  actorRole: 'student' | 'admin'
): Promise<RegistrationRecord> {
  if (usingMongo()) {
    const reg = await RegistrationModel.findById(registrationId);
    if (!reg) throw new StoreError(404, 'Registration not found.');
    if (actorRole !== 'admin' && String(reg.studentId) !== actorId) {
      throw new StoreError(403, 'You do not have permission to cancel this registration.');
    }
    if (reg.status === 'cancelled') {
      throw new StoreError(409, 'Registration is already cancelled.');
    }
    reg.status = 'cancelled';
    await reg.save();
    await EventModel.findOneAndUpdate(
      { _id: reg.eventId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );
    return {
      id: String(reg._id),
      studentId: String(reg.studentId),
      eventId: String(reg.eventId),
      registrationDate: reg.registrationDate.toISOString(),
      status: reg.status,
    };
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const reg = db.registrations.find((r) => r.id === registrationId);
    if (!reg) throw new StoreError(404, 'Registration not found.');
    if (actorRole !== 'admin' && reg.studentId !== actorId) {
      throw new StoreError(403, 'You do not have permission to cancel this registration.');
    }
    if (reg.status === 'cancelled') {
      throw new StoreError(409, 'Registration is already cancelled.');
    }
    reg.status = 'cancelled';
    const ev = db.events.find((e) => e.id === reg.eventId);
    if (ev && ev.registeredCount > 0) {
      ev.registeredCount -= 1;
    }
    await writeLocalDb(db);
    return reg;
  });
}

export async function listAnnouncements(eventId?: string): Promise<AnnouncementRecord[]> {
  if (usingMongo()) {
    const filter = eventId ? { eventId } : {};
    const docs = await AnnouncementModel.find(filter).sort({ publishedAt: -1 }).lean();
    const events = await EventModel.find().lean();
    const users = await UserModel.find().lean();
    const eventMap = new Map(events.map((e: any) => [String(e._id), e.title]));
    const userMap = new Map(users.map((u: any) => [String(u._id), u.name]));
    return docs.map((a: any) => ({
      id: String(a._id),
      title: a.title,
      message: a.message,
      eventId: a.eventId ? String(a.eventId) : null,
      eventTitle: a.eventId ? eventMap.get(String(a.eventId)) || null : null,
      createdBy: String(a.createdBy),
      createdByName: userMap.get(String(a.createdBy)) || 'CampusConnect Admin',
      publishedAt: a.publishedAt instanceof Date ? a.publishedAt.toISOString() : String(a.publishedAt),
    }));
  }

  const db = await readLocalDb();
  return db.announcements
    .filter((a) => !eventId || a.eventId === eventId)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((a) => ({
      ...a,
      eventTitle: a.eventId ? db.events.find((e) => e.id === a.eventId)?.title || null : null,
      createdByName: db.users.find((u) => u.id === a.createdBy)?.name || 'CampusConnect Admin',
    }));
}

export async function createAnnouncement(input: {
  title: string;
  message: string;
  eventId: string | null;
  createdBy: string;
}): Promise<AnnouncementRecord> {
  if (usingMongo()) {
    const doc = await AnnouncementModel.create({
      title: input.title,
      message: input.message,
      eventId: input.eventId || null,
      createdBy: input.createdBy,
    });
    const ev = input.eventId ? await EventModel.findById(input.eventId).lean() : null;
    const author = await UserModel.findById(input.createdBy).lean();
    return {
      id: String(doc._id),
      title: doc.title,
      message: doc.message,
      eventId: doc.eventId ? String(doc.eventId) : null,
      eventTitle: ev ? (ev as any).title : null,
      createdBy: String(doc.createdBy),
      createdByName: author ? (author as any).name : 'Admin',
      publishedAt: doc.publishedAt.toISOString(),
    };
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const record = {
      id: crypto.randomUUID(),
      title: input.title,
      message: input.message,
      eventId: input.eventId || null,
      createdBy: input.createdBy,
      publishedAt: new Date().toISOString(),
    };
    db.announcements.push(record);
    await writeLocalDb(db);
    return {
      ...record,
      eventTitle: record.eventId ? db.events.find((e) => e.id === record.eventId)?.title || null : null,
      createdByName: db.users.find((u) => u.id === record.createdBy)?.name || 'Admin',
    };
  });
}

export async function updateAnnouncement(
  id: string,
  input: { title?: string; message?: string; eventId?: string | null }
): Promise<AnnouncementRecord | null> {
  if (usingMongo()) {
    const doc = await AnnouncementModel.findByIdAndUpdate(id, input, { new: true });
    if (!doc) return null;
    return {
      id: String(doc._id),
      title: doc.title,
      message: doc.message,
      eventId: doc.eventId ? String(doc.eventId) : null,
      createdBy: String(doc.createdBy),
      publishedAt: doc.publishedAt.toISOString(),
    };
  }

  return withLock(async () => {
    const db = await readLocalDb();
    const item = db.announcements.find((a) => a.id === id);
    if (!item) return null;
    if (input.title !== undefined) item.title = input.title;
    if (input.message !== undefined) item.message = input.message;
    if (input.eventId !== undefined) item.eventId = input.eventId;
    await writeLocalDb(db);
    return {
      ...item,
      eventTitle: item.eventId ? db.events.find((e) => e.id === item.eventId)?.title || null : null,
      createdByName: db.users.find((u) => u.id === item.createdBy)?.name || 'Admin',
    };
  });
}

export async function deleteAnnouncement(id: string): Promise<boolean> {
  if (usingMongo()) {
    const res = await AnnouncementModel.findByIdAndDelete(id);
    return Boolean(res);
  }
  return withLock(async () => {
    const db = await readLocalDb();
    const idx = db.announcements.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    db.announcements.splice(idx, 1);
    await writeLocalDb(db);
    return true;
  });
}

export async function listUsersForAdmin(search?: string): Promise<PublicUser[]> {
  let users: PublicUser[];
  if (usingMongo()) {
    const docs = await UserModel.find().sort({ createdAt: -1 }).lean();
    users = docs.map(toPublicUser);
  } else {
    const db = await readLocalDb();
    users = db.users
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublicUser);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    users = users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.rollNumber.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
    );
  }
  return users;
}

export async function getAdminAnalytics() {
  let events: EventRecord[];
  let registrations: RegistrationRecord[];
  let users: PublicUser[];
  let announcementsCount: number;

  if (usingMongo()) {
    const [evDocs, regDocs, userDocs, annCount] = await Promise.all([
      EventModel.find().lean(),
      RegistrationModel.find().lean(),
      UserModel.find().lean(),
      AnnouncementModel.countDocuments(),
    ]);
    events = evDocs.map(toEventRecord);
    registrations = regDocs.map((r: any) => ({
      id: String(r._id),
      studentId: String(r.studentId),
      eventId: String(r.eventId),
      registrationDate: r.registrationDate instanceof Date ? r.registrationDate.toISOString() : String(r.registrationDate),
      status: r.status,
    }));
    users = userDocs.map(toPublicUser);
    announcementsCount = annCount;
  } else {
    const db = await readLocalDb();
    events = db.events.map(toEventRecord);
    registrations = db.registrations;
    users = db.users.map(toPublicUser);
    announcementsCount = db.announcements.length;
  }

  const totalCapacity = events.reduce((acc, e) => acc + e.maxParticipants, 0);
  const totalOccupied = events.reduce((acc, e) => acc + e.registeredCount, 0);
  const confirmedRegistrations = registrations.filter((r) => r.status === 'confirmed').length;
  const studentCount = users.filter((u) => u.role === 'student').length;

  const categoryMap = new Map<string, { category: string; events: number; registrations: number; capacity: number }>();
  for (const ev of events) {
    const entry = categoryMap.get(ev.category) || {
      category: ev.category,
      events: 0,
      registrations: 0,
      capacity: 0,
    };
    entry.events += 1;
    entry.registrations += ev.registeredCount;
    entry.capacity += ev.maxParticipants;
    categoryMap.set(ev.category, entry);
  }

  const departmentMap = new Map<string, number>();
  for (const u of users.filter((usr) => usr.role === 'student')) {
    departmentMap.set(u.department, (departmentMap.get(u.department) || 0) + 1);
  }

  return {
    summary: {
      totalEvents: events.length,
      upcomingEvents: events.filter((e) => e.status === 'upcoming').length,
      totalStudents: studentCount,
      confirmedRegistrations,
      totalCapacity,
      totalOccupied,
      occupancyRate: totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
      announcementsCount,
    },
    categoryBreakdown: Array.from(categoryMap.values()).sort((a, b) => b.registrations - a.registrations),
    departmentBreakdown: Array.from(departmentMap.entries()).map(([department, count]) => ({
      department,
      count,
    })),
    topEvents: events
      .slice()
      .sort((a, b) => b.registeredCount - a.registeredCount)
      .slice(0, 5)
      .map((e) => ({
        id: e.id,
        title: e.title,
        category: e.category,
        registeredCount: e.registeredCount,
        maxParticipants: e.maxParticipants,
        occupancyPercent: e.maxParticipants > 0 ? Math.round((e.registeredCount / e.maxParticipants) * 100) : 0,
      })),
  };
}
