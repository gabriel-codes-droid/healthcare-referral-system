// Checks firestore.rules against the local emulator. Run with: npm run test:rules
const PROJECT = 'demo-sympra';
const BASE = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${PROJECT}/databases/(default)/documents`;

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (uid) =>
  `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, email: `${uid}@example.org`, iat: 1, exp: 9999999999, aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}` })}.`;
const encode = (data) => ({
  fields: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, { stringValue: value }]))
});

async function call(uid, method, path, data, mask) {
  const query = mask ? `?${mask.map((field) => `updateMask.fieldPaths=${field}`).join('&')}` : '';
  const token = uid === 'owner' ? 'owner' : uid && tokenFor(uid);
  const response = await fetch(`${BASE}/${path}${query}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: data && JSON.stringify(encode(data))
  });
  return response.status;
}

const seed = (path, data) => call('owner', 'PATCH', path, data);
const profile = (uid, extra = {}) => ({
  id: uid, name: uid, email: `${uid}@example.org`, role: 'clinic', organization: 'Kacyiru', avatar: '', ...extra
});

await seed('users/legacy', profile('legacy'));
await seed('users/approved', profile('approved', { status: 'approved' }));
await seed('users/pending', profile('pending', { status: 'pending' }));
await seed('users/rejected', profile('rejected', { status: 'rejected' }));
await seed('users/admin', profile('admin', { role: 'admin' }));
await seed('users/hospital', profile('hospital', { role: 'hospital', organization: 'Lakeview', status: 'approved' }));
await seed('users/leaver', profile('leaver', { status: 'rejected' }));
await seed('patients/p1', { name: 'Sample' });
await seed('visits/v1', { patientId: 'p1' });
await seed('prescriptions/x1', { patientId: 'p1' });
await seed('attachments/f1', { patientId: 'p1' });
await seed('labResults/l1', { patientId: 'p1' });
await seed('labTests/t1', { requestedByOrg: 'Kacyiru' });
await seed('appointments/a1', { hospitalName: 'Lakeview' });
await seed('doctors/d1', { name: 'Sample' });
await seed('hospitals/h1', { name: 'Lakeview' });
await seed('referrals/r1', { fromOrganization: 'Kacyiru', toOrganization: 'Lakeview' });
await seed('messages/m1', { referralId: 'r1', senderId: 'approved' });

let failed = 0;
async function expect(allowed, label, ...request) {
  const status = await call(...request);
  const ok = allowed ? status === 200 : status === 403;
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label} (${status})`);
}

const records = ['patients/p1', 'visits/v1', 'prescriptions/x1', 'attachments/f1', 'labResults/l1', 'labTests/t1',
  'appointments/a1', 'doctors/d1', 'hospitals/h1', 'referrals/r1', 'messages/m1'];
for (const path of records) {
  for (const uid of [null, 'pending', 'rejected', 'noprofile']) await expect(false, `${uid || 'signed out'} cannot read ${path}`, uid, 'GET', path);
  for (const uid of ['legacy', 'approved', 'admin']) await expect(true, `${uid} reads ${path}`, uid, 'GET', path);
}
await expect(false, 'pending cannot list patients', 'pending', 'GET', 'patients');
await expect(true, 'approved lists patients', 'approved', 'GET', 'patients');
await expect(false, 'pending cannot create patients', 'pending', 'PATCH', 'patients/p2', { name: 'x' });
await expect(true, 'approved creates patients', 'approved', 'PATCH', 'patients/p3', { name: 'x' });
await expect(true, 'hospital reads its referral', 'hospital', 'GET', 'referrals/r1');
await expect(false, 'pending cannot write audit logs', 'pending', 'PATCH', 'auditLogs/g1', { userId: 'pending' });

await expect(true, 'new user registers as pending', 'new1', 'PATCH', 'users/new1', profile('new1', { status: 'pending' }));
await expect(false, 'cannot register as approved', 'new2', 'PATCH', 'users/new2', profile('new2', { status: 'approved' }));
await expect(false, 'cannot register without a status', 'new2', 'PATCH', 'users/new2', profile('new2'));
await expect(false, 'cannot register as admin', 'new2', 'PATCH', 'users/new2', profile('new2', { status: 'pending', role: 'admin' }));
await expect(false, 'cannot register with another email', 'new2', 'PATCH', 'users/new2', profile('new2', { status: 'pending', email: 'boss@example.org' }));
await expect(false, 'cannot create a profile for someone else', 'new2', 'PATCH', 'users/new3', profile('new3', { status: 'pending' }));

await expect(true, 'pending reads own profile', 'pending', 'GET', 'users/pending');
await expect(false, 'pending cannot approve itself', 'pending', 'PATCH', 'users/pending', { status: 'approved' }, ['status']);
await expect(false, 'pending cannot remove its status', 'pending', 'PATCH', 'users/pending', {}, ['status']);
await expect(false, 'approved cannot change role', 'approved', 'PATCH', 'users/approved', { role: 'admin' }, ['role']);
await expect(false, 'approved cannot change organization', 'approved', 'PATCH', 'users/approved', { organization: 'Lakeview' }, ['organization']);
await expect(false, 'approved cannot claim another email', 'approved', 'PATCH', 'users/approved', { email: 'boss@example.org' }, ['email']);
await expect(true, 'approved changes own name', 'approved', 'PATCH', 'users/approved', { name: 'New name' }, ['name']);
await expect(true, 'legacy changes own name', 'legacy', 'PATCH', 'users/legacy', { name: 'New name' }, ['name']);
await expect(false, 'approved cannot list users', 'approved', 'GET', 'users');
await expect(false, 'approved cannot approve others', 'approved', 'PATCH', 'users/pending', { status: 'approved' }, ['status']);

await call('leaver', 'DELETE', 'users/leaver');
await expect(false, 'deleting a profile does not reset approval', 'leaver', 'PATCH', 'users/leaver', profile('leaver', { status: 'approved' }));

await expect(true, 'admin lists users', 'admin', 'GET', 'users');
await expect(true, 'admin approves', 'admin', 'PATCH', 'users/pending', { status: 'approved' }, ['status']);
await expect(true, 'newly approved user reads patients', 'pending', 'GET', 'patients/p1');
await expect(true, 'admin suspends', 'admin', 'PATCH', 'users/legacy', { status: 'rejected' }, ['status']);
await expect(false, 'suspended user loses access', 'legacy', 'GET', 'patients/p1');

console.log(failed ? `\n${failed} check(s) failed` : '\nAll rule checks passed');
process.exit(failed ? 1 : 0);
