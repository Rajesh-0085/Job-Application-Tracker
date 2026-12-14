const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { createApp } = require('../backend/server');
const { connectDB } = require('../backend/config/db');
const User = require('../backend/models/User');
const { Application } = require('../backend/models/Application');

let mongoServer;
let httpServer;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { status: res.status, data };
}

describe('Job Application Tracker REST API', () => {
  before(async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_dinterns_task_03';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.NODE_ENV = 'test';

    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());

    const app = createApp();
    httpServer = http.createServer(app);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Application.deleteMany({})]);
  });

  it('registers a user, hashes password with bcrypt, and prevents duplicate emails', async () => {
    const res = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex Morgan',
        email: 'alex@example.com',
        password: 'Password@123',
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.ok(res.data.token);
    assert.equal(res.data.user.email, 'alex@example.com');
    assert.equal(res.data.user.password, undefined);

    const dbUser = await User.findById(res.data.user.id).select('+password');
    assert.ok(dbUser);
    assert.notEqual(dbUser.password, 'Password@123');
    assert.ok(dbUser.password.startsWith('$2b$'));

    const dup = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alex Duplicate',
        email: 'alex@example.com',
        password: 'Password@123',
      },
    });
    assert.equal(dup.status, 409);
  });

  it('validates registration input and enforces login credential checks', async () => {
    const badReg = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: '123' },
    });
    assert.equal(badReg.status, 400);

    await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Jamie Lee',
        email: 'jamie@example.com',
        password: 'StrongPass@99',
      },
    });

    const wrongPass = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'jamie@example.com', password: 'WrongPassword' },
    });
    assert.equal(wrongPass.status, 401);

    const okLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'jamie@example.com', password: 'StrongPass@99' },
    });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.data.token);
    assert.equal(okLogin.data.user.name, 'Jamie Lee');
  });

  it('blocks unauthenticated access to private application endpoints', async () => {
    const listRes = await api('/api/applications');
    assert.equal(listRes.status, 401);

    const createRes = await api('/api/applications', {
      method: 'POST',
      body: {
        company: 'Stripe',
        role: 'Backend Engineer',
        applicationDate: '2026-12-01',
        status: 'Applied',
      },
    });
    assert.equal(createRes.status, 401);
  });

  it('supports full CRUD, database-computed summary counts, status filtering, and search', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Taylor Swift',
        email: 'taylor@example.com',
        password: 'Password@123',
      },
    });
    const token = reg.data.token;

    const samples = [
      { company: 'Stripe', role: 'Full Stack Engineer', applicationDate: '2026-12-08', status: 'Interview' },
      { company: 'Linear', role: 'Frontend Engineer', applicationDate: '2026-12-06', status: 'Shortlisted' },
      { company: 'Atlassian', role: 'Backend Developer', applicationDate: '2026-12-04', status: 'Selected' },
      { company: 'Shopify', role: 'Web Engineer', applicationDate: '2026-12-02', status: 'Applied' },
      { company: 'Figma', role: 'UI Engineer', applicationDate: '2026-11-28', status: 'Rejected' },
    ];

    const createdIds = [];
    for (const item of samples) {
      const created = await api('/api/applications', { method: 'POST', token, body: item });
      assert.equal(created.status, 201);
      createdIds.push(created.data.application.id);
    }

    // Validation rejection on invalid status
    const badCreate = await api('/api/applications', {
      method: 'POST',
      token,
      body: { company: 'Acme', role: 'Dev', applicationDate: '2026-12-01', status: 'Ghosting' },
    });
    assert.equal(badCreate.status, 400);

    // Fetch all + verify DB summary aggregation
    const allRes = await api('/api/applications', { token });
    assert.equal(allRes.status, 200);
    assert.equal(allRes.data.count, 5);
    assert.deepEqual(allRes.data.summary, {
      total: 5,
      Applied: 1,
      Shortlisted: 1,
      Interview: 1,
      Selected: 1,
      Rejected: 1,
    });

    // Filter by status
    const interviewRes = await api('/api/applications?status=Interview', { token });
    assert.equal(interviewRes.status, 200);
    assert.equal(interviewRes.data.count, 1);
    assert.equal(interviewRes.data.applications[0].company, 'Stripe');

    // Invalid status filter
    const badFilter = await api('/api/applications?status=Unknown', { token });
    assert.equal(badFilter.status, 400);

    // Search by company or role
    const searchRes = await api('/api/applications?search=backend', { token });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.count, 1);
    assert.equal(searchRes.data.applications[0].company, 'Atlassian');

    // Get single
    const singleRes = await api(`/api/applications/${createdIds[0]}`, { token });
    assert.equal(singleRes.status, 200);
    assert.equal(singleRes.data.application.company, 'Stripe');

    // Update
    const updateRes = await api(`/api/applications/${createdIds[3]}`, {
      method: 'PUT',
      token,
      body: {
        company: 'Shopify',
        role: 'Senior Web Engineer',
        applicationDate: '2026-12-02',
        status: 'Interview',
      },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.application.status, 'Interview');
    assert.equal(updateRes.data.application.role, 'Senior Web Engineer');

    // Verify summary updated in DB
    const afterUpdate = await api('/api/applications', { token });
    assert.equal(afterUpdate.data.summary.Applied, 0);
    assert.equal(afterUpdate.data.summary.Interview, 2);

    // Delete
    const delRes = await api(`/api/applications/${createdIds[4]}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(delRes.status, 200);

    const missingRes = await api(`/api/applications/${createdIds[4]}`, { token });
    assert.equal(missingRes.status, 404);
  });

  it('enforces per-user ownership authorization across GET, PUT, and DELETE', async () => {
    const userA = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'User A', email: 'usera@example.com', password: 'Password@123' },
    });
    const userB = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'User B', email: 'userb@example.com', password: 'Password@123' },
    });

    const created = await api('/api/applications', {
      method: 'POST',
      token: userA.data.token,
      body: {
        company: 'Vercel',
        role: 'Platform Engineer',
        applicationDate: '2026-12-09',
        status: 'Applied',
      },
    });
    const appId = created.data.application.id;

    // User B list does not contain User A's record
    const listB = await api('/api/applications', { token: userB.data.token });
    assert.equal(listB.status, 200);
    assert.equal(listB.data.count, 0);

    // User B cannot read, update, or delete User A's record
    const getB = await api(`/api/applications/${appId}`, { token: userB.data.token });
    assert.equal(getB.status, 403);

    const putB = await api(`/api/applications/${appId}`, {
      method: 'PUT',
      token: userB.data.token,
      body: { status: 'Selected' },
    });
    assert.equal(putB.status, 403);

    const delB = await api(`/api/applications/${appId}`, {
      method: 'DELETE',
      token: userB.data.token,
    });
    assert.equal(delB.status, 403);
  });

  it('serves static frontend pages cleanly', async () => {
    for (const page of ['/index.html', '/login.html', '/signup.html', '/dashboard.html', '/applications.html', '/add-application.html', '/edit-application.html', '/css/styles.css', '/js/api.js']) {
      const res = await fetch(`${baseUrl}${page}`);
      assert.equal(res.status, 200, `Expected 200 for ${page}`);
    }
  });
});
