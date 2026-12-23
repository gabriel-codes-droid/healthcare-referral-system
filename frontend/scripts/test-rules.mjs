// Checks firestore.rules against the local emulator. Run with: npm run test:rules
const PROJECT = 'demo-sympra';
const BASE = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${PROJECT}/databases/(default)/documents`;

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (uid) =>
  `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, email: `${uid}@example.org`, iat: 1, exp: 9999999999, aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}` })}.`;
const encode = (data) => ({
  fields: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encodeValue(value)]))
});
const encodeValue = (value) =>
  Array.isArray(value) ? { arrayValue: { values: value.map(encodeValue) } } : typeof value === 'boolean' ? { booleanValue: value } : { stringValue: value };

/** Runs a filtered list query as the app does. Returns the ids, or the error status. */
async function list(uid, collectionId, ...filters) {
  const response = await fetch(`${BASE}:runQuery`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${tokenFor(uid)}` },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        ...(filters.length && {
          where: {
            compositeFilter: {
              op: 'AND',
              filters: filters.map(([field, op, value]) => ({
                fieldFilter: { field: { fieldPath: field }, op, value: encodeValue(value) }
              }))
            }
          }
        })
      }
    })
  });
  if (!response.ok) return response.status;
  return (await response.json()).filter((row) => row.document).map((row) => row.document.name.split('/').pop()).sort().join();
}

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
await seed('users/outsider', profile('outsider', { organization: 'Elsewhere', status: 'approved' }));
await seed('users/outhospital', profile('outhospital', { role: 'hospital', organization: 'Farview', status: 'approved' }));
await seed('users/lab', profile('lab', { role: 'lab', organization: 'Biolab', status: 'approved' }));
await seed('users/outlab', profile('outlab', { role: 'lab', organization: 'Otherlab', status: 'approved' }));
await seed('users/noorg', profile('noorg', { organization: '', status: 'approved' }));
await seed('users/solo', profile('solo', { organization: 'Independent', status: 'approved' }));
await seed('users/boss', profile('boss', { status: 'approved', orgAdmin: true }));
await seed('users/boss2', profile('boss2', { status: 'approved', orgAdmin: true }));
await seed('users/oldboss', profile('oldboss', { status: 'rejected', orgAdmin: true }));
await seed('users/soloboss', profile('soloboss', { organization: 'Independent', status: 'approved', orgAdmin: true }));
await seed('users/solonew', profile('solonew', { organization: 'Independent', status: 'pending' }));
await seed('users/joiner', profile('joiner', { status: 'pending' }));
await seed('users/farjoiner', profile('farjoiner', { organization: 'Elsewhere', status: 'pending' }));
await seed('patients/solo', { name: 'Solo', careOrgs: ['Independent'] });
await seed('patients/p1', { name: 'Sample', createdBy: 'approved', createdByOrg: 'Kacyiru', careOrgs: ['Kacyiru', 'Lakeview', 'Biolab'] });
await seed('patients/other', { name: 'Other', createdBy: 'outsider', createdByOrg: 'Elsewhere', careOrgs: ['Elsewhere'] });
await seed('patients/unshared', { name: 'No careOrgs' });
await seed('visits/other', { patientId: 'other' });
await seed('visits/v1', { patientId: 'p1' });
await seed('prescriptions/x1', { patientId: 'p1' });
await seed('attachments/f1', { patientId: 'p1' });
await seed('labResults/l1', { patientId: 'p1', labTestId: 't1', orgs: ['Biolab', 'Kacyiru'] });
await seed('labTests/t1', { patientId: 'p1', labName: 'Biolab', requestedByOrg: 'Kacyiru' });
await seed('appointments/a1', { patientId: 'p1', hospitalName: 'Lakeview', orgs: ['Lakeview', 'Kacyiru'] });
await seed('doctorSlots/d1_2030-01-01_09:00', { doctorId: 'd1', date: '2030-01-01', time: '09:00' });
await seed('doctors/d1', { name: 'Sample' });
await seed('hospitals/h1', { name: 'Lakeview' });
await seed('referrals/r1', { patientId: 'p1', fromOrganization: 'Kacyiru', toOrganization: 'Lakeview' });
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
await expect(false, 'approved cannot list every patient', 'approved', 'GET', 'patients');
await expect(true, 'admin lists every patient', 'admin', 'GET', 'patients');
await expect(false, 'pending cannot create patients', 'pending', 'PATCH', 'patients/p2', { name: 'x' });
const newPatient = (uid, org, extra = {}) => ({ name: 'x', createdBy: uid, createdByOrg: org, careOrgs: [org], ...extra });
await expect(true, 'approved creates patients', 'approved', 'PATCH', 'patients/p3', newPatient('approved', 'Kacyiru'));
await expect(false, 'cannot create a patient for another organization', 'approved', 'PATCH', 'patients/p4', newPatient('approved', 'Elsewhere'));
await expect(false, 'lab cannot create patients', 'lab', 'PATCH', 'patients/p4', newPatient('lab', 'Biolab'));
await expect(false, 'account without an organization cannot create patients', 'noorg', 'PATCH', 'patients/p4', newPatient('noorg', ''));

await expect(false, 'Independent accounts cannot create patients', 'solo', 'PATCH', 'patients/p4', newPatient('solo', 'Independent'));
await expect(false, 'Independent accounts do not share patients', 'solo', 'GET', 'patients/solo');

// Only the care team can open a patient
const chart = ['patients/p1', 'visits/v1', 'prescriptions/x1', 'attachments/f1'];
for (const path of [...chart, 'labResults/l1', 'labTests/t1', 'appointments/a1', 'referrals/r1', 'messages/m1']) {
  for (const uid of ['outsider', 'outhospital', 'outlab', 'noorg']) await expect(false, `${uid} cannot read ${path}`, uid, 'GET', path);
}
for (const path of chart) for (const uid of ['hospital', 'lab']) await expect(true, `${uid} reads ${path}`, uid, 'GET', path);
await expect(true, 'lab reads its test', 'lab', 'GET', 'labTests/t1');
await expect(true, 'lab reads its result', 'lab', 'GET', 'labResults/l1');
await expect(true, 'hospital reads its appointment', 'hospital', 'GET', 'appointments/a1');
await expect(false, 'a patient with no careOrgs is hidden', 'approved', 'GET', 'patients/unshared');
await expect(true, 'admin reads a patient with no careOrgs', 'admin', 'GET', 'patients/unshared');

// Nobody can let themselves in
const all = ['Kacyiru', 'Lakeview', 'Biolab'];
await expect(false, 'outsider cannot add itself', 'outsider', 'PATCH', 'patients/p1', { careOrgs: [...all, 'Elsewhere'] }, ['careOrgs']);
await expect(false, 'lab cannot edit a patient', 'lab', 'PATCH', 'patients/p1', { careOrgs: [...all, 'Otherlab'] }, ['careOrgs']);
await expect(false, 'member cannot remove another organization', 'hospital', 'PATCH', 'patients/p1', { careOrgs: ['Lakeview'] }, ['careOrgs']);
await expect(false, 'member cannot rewrite who registered a patient', 'hospital', 'PATCH', 'patients/p1', { createdByOrg: 'Lakeview' }, ['createdByOrg']);
await expect(true, 'member edits allergies', 'hospital', 'PATCH', 'patients/p1', { allergies: ['Nuts'] }, ['allergies']);
await expect(true, 'member brings in another organization', 'approved', 'PATCH', 'patients/p3', { careOrgs: ['Kacyiru', 'Farview'] }, ['careOrgs']);
await expect(true, 'the organization brought in can then read', 'outhospital', 'GET', 'patients/p3');
const referral = { patientId: 'p1', toOrganization: 'Lakeview' };
await expect(false, 'outsider cannot refer the patient', 'outsider', 'PATCH', 'referrals/r2', { ...referral, fromOrganization: 'Elsewhere' });
await expect(true, 'member refers the patient', 'approved', 'PATCH', 'referrals/r3', { ...referral, fromOrganization: 'Kacyiru' });
await expect(false, 'referral cannot be pointed at another patient', 'approved', 'PATCH', 'referrals/r3', { patientId: 'other' }, ['patientId']);
await expect(true, 'hospital answers a referral', 'hospital', 'PATCH', 'referrals/r3', { status: 'accepted' }, ['status']);
await expect(false, 'outsider cannot add visits', 'outsider', 'PATCH', 'visits/v2', { patientId: 'p1' });
await expect(true, 'member adds visits', 'hospital', 'PATCH', 'visits/v2', { patientId: 'p1' });
await expect(false, 'visit cannot be moved to another patient', 'hospital', 'PATCH', 'visits/v2', { patientId: 'other' }, ['patientId']);
await expect(false, 'outsider cannot attach files', 'outsider', 'PATCH', 'attachments/f2', { patientId: 'p1', uploadedById: 'outsider' });
await expect(true, 'lab attaches files', 'lab', 'PATCH', 'attachments/f3', { patientId: 'p1', uploadedById: 'lab' });
await expect(false, 'outsider cannot delete files', 'outsider', 'DELETE', 'attachments/f1');
await expect(false, 'outsider cannot request a test', 'outsider', 'PATCH', 'labTests/t2', { patientId: 'p1', labName: 'Otherlab', requestedByOrg: 'Elsewhere' });
await expect(true, 'member requests a test', 'approved', 'PATCH', 'labTests/t3', { patientId: 'p1', labName: 'Biolab', requestedByOrg: 'Kacyiru' });
await expect(false, 'another lab cannot update the test', 'outlab', 'PATCH', 'labTests/t3', { status: 'completed' }, ['status']);
await expect(false, 'another lab cannot take over the test', 'outlab', 'PATCH', 'labTests/t3', { labName: 'Otherlab' }, ['labName']);
const result = { patientId: 'p1', labTestId: 't3', orgs: ['Biolab', 'Kacyiru'] };
await expect(false, 'another lab cannot add results', 'outlab', 'PATCH', 'labResults/l2', result);
await expect(false, 'results cannot be shared more widely', 'lab', 'PATCH', 'labResults/l2', { ...result, orgs: ['Biolab', 'Kacyiru', 'Elsewhere'] });
await expect(true, 'lab adds results', 'lab', 'PATCH', 'labResults/l2', result);
await expect(true, 'lab completes the test', 'lab', 'PATCH', 'labTests/t3', { status: 'completed' }, ['status']);
await expect(false, 'outsider cannot book the patient', 'outsider', 'PATCH', 'appointments/a2', { patientId: 'p1', orgs: ['Elsewhere'] });
await expect(true, 'member books the patient', 'approved', 'PATCH', 'appointments/a3', { patientId: 'p1', orgs: ['Lakeview', 'Kacyiru'] });
const slot = { doctorId: 'd1', date: '2030-01-01', time: '09:30' };
await expect(true, 'a free time can be booked', 'approved', 'PATCH', 'doctorSlots/d1_2030-01-01_09:30', slot);
await expect(false, 'a booked time cannot be booked again', 'outsider', 'PATCH', 'doctorSlots/d1_2030-01-01_09:30', slot);
await expect(false, 'booked times cannot hold patient details', 'approved', 'PATCH', 'doctorSlots/d1_2030-01-01_10:00', { ...slot, time: '10:00', patientName: 'x' });
await expect(true, 'others see booked times', 'outsider', 'GET', 'doctorSlots/d1_2030-01-01_09:00');

// The list queries the app sends
async function expectList(wanted, label, ...request) {
  const got = await list(...request);
  if (got !== wanted) failed += 1;
  console.log(`${got === wanted ? 'ok  ' : 'FAIL'} ${label} (${got})`);
}
await expectList('p1,p3', 'clinic lists its patients', 'approved', 'patients', ['careOrgs', 'ARRAY_CONTAINS', 'Kacyiru']);
await expectList('p1', 'lab lists its patients', 'lab', 'patients', ['careOrgs', 'ARRAY_CONTAINS', 'Biolab']);
await expectList(403, 'outsider cannot list for another organization', 'outsider', 'patients', ['careOrgs', 'ARRAY_CONTAINS', 'Kacyiru']);
await expectList('v1,v2', 'member lists visits', 'hospital', 'visits', ['patientId', 'EQUAL', 'p1']);
await expectList(403, 'outsider cannot list visits', 'outsider', 'visits', ['patientId', 'EQUAL', 'p1']);
await expectList(403, 'member cannot list all visits', 'approved', 'visits');
await expectList('x1', 'member lists prescriptions', 'lab', 'prescriptions', ['patientId', 'EQUAL', 'p1']);
await expectList('f1,f3', 'member lists attachments', 'lab', 'attachments', ['patientId', 'EQUAL', 'p1']);
await expectList('a1,a3', 'clinic lists its appointments', 'approved', 'appointments', ['orgs', 'ARRAY_CONTAINS', 'Kacyiru']);
await expectList(403, 'clinic cannot list all appointments', 'approved', 'appointments');
await expectList('l1,l2', 'lab lists its results', 'lab', 'labResults', ['orgs', 'ARRAY_CONTAINS', 'Biolab']);
await expectList(403, 'nobody lists all results', 'approved', 'labResults');
await expectList('t1,t3', 'lab lists its tests', 'lab', 'labTests', ['labName', 'EQUAL', 'Biolab']);
await expectList('d1_2030-01-01_09:00,d1_2030-01-01_09:30', 'anyone sees when a doctor is busy', 'outsider', 'doctorSlots', ['doctorId', 'EQUAL', 'd1'], ['date', 'EQUAL', '2030-01-01']);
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

const staffOf = (org) => [['organization', 'EQUAL', org], ['role', 'IN', ['clinic', 'hospital', 'lab']]];
await expectList('approved,boss,boss2,joiner,leaver,legacy,new1,oldboss,pending,rejected', 'manager lists own staff, not the admin', 'boss', 'users', ...staffOf('Kacyiru'));
await expectList(403, 'manager cannot list another organization', 'boss', 'users', ...staffOf('Elsewhere'));
await expectList(403, 'manager cannot list everyone', 'boss', 'users');
await expectList(403, 'ordinary staff cannot list colleagues', 'approved', 'users', ...staffOf('Kacyiru'));
await expectList(403, 'suspended manager cannot list staff', 'oldboss', 'users', ...staffOf('Kacyiru'));
await expectList(403, 'Independent is not an organization to manage', 'soloboss', 'users', ...staffOf('Independent'));
const setTo = (status) => [{ status }, ['status']];
await expect(false, 'suspended manager cannot approve', 'oldboss', 'PATCH', 'users/joiner', ...setTo('approved'));
await expect(false, 'Independent manager cannot approve', 'soloboss', 'PATCH', 'users/solonew', ...setTo('approved'));
await expect(false, 'manager cannot approve another organization', 'boss', 'PATCH', 'users/farjoiner', ...setTo('approved'));
await expect(false, 'manager cannot suspend an admin', 'boss', 'PATCH', 'users/admin', ...setTo('rejected'));
await expect(false, 'manager cannot suspend another manager', 'boss', 'PATCH', 'users/boss2', ...setTo('rejected'));
await expect(false, 'manager cannot change own status', 'boss', 'PATCH', 'users/boss', ...setTo('rejected'));
await expect(false, 'manager cannot set an unknown status', 'boss', 'PATCH', 'users/joiner', ...setTo('admin'));
await expect(false, 'manager cannot clear a status', 'boss', 'PATCH', 'users/joiner', {}, ['status']);
await expect(false, 'manager cannot make admins', 'boss', 'PATCH', 'users/joiner', { status: 'approved', role: 'admin' }, ['status', 'role']);
await expect(false, 'manager cannot make managers', 'boss', 'PATCH', 'users/joiner', { status: 'approved', orgAdmin: true }, ['status', 'orgAdmin']);
await expect(false, 'manager cannot move staff to another organization', 'boss', 'PATCH', 'users/joiner', { status: 'approved', organization: 'Elsewhere' }, ['status', 'organization']);
await expect(false, 'manager cannot make themselves admin', 'boss', 'PATCH', 'users/boss', { role: 'admin' }, ['role']);
await expect(false, 'manager cannot delete staff', 'boss', 'DELETE', 'users/joiner');
await expect(false, 'staff cannot make themselves manager', 'approved', 'PATCH', 'users/approved', { orgAdmin: true }, ['orgAdmin']);
await expect(false, 'cannot register as manager', 'new2', 'PATCH', 'users/new2', profile('new2', { status: 'pending', orgAdmin: true }));
await expect(false, 'joiner reads nothing before approval', 'joiner', 'GET', 'patients/p1');
await expect(true, 'manager approves own staff', 'boss', 'PATCH', 'users/joiner', ...setTo('approved'));
await expect(true, 'joiner reads patients after approval', 'joiner', 'GET', 'patients/p1');
await expect(true, 'manager suspends own staff', 'boss', 'PATCH', 'users/joiner', ...setTo('rejected'));
await expect(false, 'suspended joiner loses access', 'joiner', 'GET', 'patients/p1');
await expect(true, 'admin makes a manager', 'admin', 'PATCH', 'users/outhospital', { orgAdmin: true }, ['orgAdmin']);

await call('leaver', 'DELETE', 'users/leaver');
await expect(false, 'deleting a profile does not reset approval', 'leaver', 'PATCH', 'users/leaver', profile('leaver', { status: 'approved' }));

await expect(true, 'admin lists users', 'admin', 'GET', 'users');
await expect(true, 'admin approves', 'admin', 'PATCH', 'users/pending', { status: 'approved' }, ['status']);
await expect(true, 'newly approved user reads patients', 'pending', 'GET', 'patients/p1');
await expect(true, 'admin suspends', 'admin', 'PATCH', 'users/legacy', { status: 'rejected' }, ['status']);
await expect(false, 'suspended user loses access', 'legacy', 'GET', 'patients/p1');

console.log(failed ? `\n${failed} check(s) failed` : '\nAll rule checks passed');
process.exit(failed ? 1 : 0);
