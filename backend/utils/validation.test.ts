import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAvailableSeats,
  containsNoSqlOperator,
  isRegistrationOpen,
  isSafeHttpOrLocalAssetUrl,
  validateEventInput,
  validateStudentRegistration,
} from './validation.ts';

test('computeAvailableSeats clamps at zero and calculates remaining seats', () => {
  assert.equal(computeAvailableSeats(100, 42), 58);
  assert.equal(computeAvailableSeats(50, 50), 0);
  assert.equal(computeAvailableSeats(50, 65), 0);
});

test('isRegistrationOpen checks status, deadline, and capacity', () => {
  const future = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
  const past = new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 10);

  assert.equal(
    isRegistrationOpen({
      status: 'upcoming',
      registrationDeadline: future,
      maxParticipants: 100,
      registeredCount: 10,
    }).open,
    true
  );

  assert.equal(
    isRegistrationOpen({
      status: 'cancelled',
      registrationDeadline: future,
      maxParticipants: 100,
      registeredCount: 10,
    }).open,
    false
  );

  assert.equal(
    isRegistrationOpen({
      status: 'upcoming',
      registrationDeadline: past,
      maxParticipants: 100,
      registeredCount: 10,
    }).open,
    false
  );

  assert.equal(
    isRegistrationOpen({
      status: 'upcoming',
      registrationDeadline: future,
      maxParticipants: 100,
      registeredCount: 100,
    }).open,
    false
  );
});

test('containsNoSqlOperator detects mongo operators and dotted keys', () => {
  assert.equal(containsNoSqlOperator({ email: 'student@college.edu' }), false);
  assert.equal(containsNoSqlOperator({ email: { $gt: '' } }), true);
  assert.equal(containsNoSqlOperator({ 'nested.key': 'val' }), true);
});

test('isSafeHttpOrLocalAssetUrl blocks javascript: and traversal URLs', () => {
  assert.equal(isSafeHttpOrLocalAssetUrl('/src/assets/images/poster.jpg'), true);
  assert.equal(isSafeHttpOrLocalAssetUrl('https://res.cloudinary.com/demo/image/upload/test.jpg'), true);
  assert.equal(isSafeHttpOrLocalAssetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpOrLocalAssetUrl('/src/assets/../secret.txt'), false);
});

test('validateStudentRegistration validates required student fields', () => {
  const bad = validateStudentRegistration({
    name: 'A',
    email: 'not-an-email',
    password: '123',
    rollNumber: '',
    department: '',
    academicYear: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.password);
  assert.ok(bad.errors.rollNumber);

  const good = validateStudentRegistration({
    name: 'Priya Nair',
    email: 'PRIYA@campus.edu',
    password: 'StrongPassword123',
    rollNumber: 'cs2026',
    department: 'Computer Science',
    academicYear: '2nd Year',
  });
  assert.equal(good.valid, true);
  assert.equal(good.data.email, 'priya@campus.edu');
  assert.equal(good.data.rollNumber, 'CS2026');
});

test('validateEventInput validates categories, pricing, and capacity', () => {
  const future = new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10);
  const res = validateEventInput({
    title: 'Robotics Sprint',
    description: 'Build autonomous navigation robots in teams across two rounds.',
    category: 'Technical',
    posterUrl: '/src/assets/images/poster_robotics_1797093969042.jpg',
    date: future,
    startTime: '10:00',
    endTime: '16:00',
    venue: 'Lab C',
    registrationDeadline: future,
    maxParticipants: 80,
    organizer: 'Robotics Club',
    isFree: false,
    price: 15,
  });
  assert.equal(res.valid, true);
  assert.equal(res.data.maxParticipants, 80);
  assert.equal(res.data.price, 15);
});
