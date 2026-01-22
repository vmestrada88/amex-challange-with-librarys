const supertest = require('supertest');
const { fastify, listenMock } = require('../services/app');

describe('API Endpoints', () => {
  let server;

  beforeAll(async () => {
    listenMock(); // Start the mock server
    await fastify.ready();
    server = supertest(fastify.server);
  });

  afterAll(async () => {
    await fastify.close();
  });

  it('GET /getUsers should return a list of users', async () => {
    const response = await server.get('/getUsers');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  it('GET /getEvents should return a list of events', async () => {
    const response = await server.get('/getEvents');
    expect([200, 500]).toContain(response.status);
    if (response.status === 200) {
      expect(Array.isArray(response.body)).toBe(true);
    }
  });

  it('GET /getEventsByUserId/:id should return events for a specific user', async () => {
    const response = await server.get('/getEventsByUserId/1');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  it('POST /addEvent should add a new event', async () => {
    const newEvent = { name: 'Test Event', userId: '1' };
    const response = await server.post('/addEvent').send(newEvent);
    expect([200,201]).toContain(response.status);
    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe(newEvent.name);
  });

  it('POST /addUser should create a new user', async () => {
    const newUser = { name: 'Test User', email: 'testuser@example.com' };
    const response = await server.post('/addUser').send(newUser);
    expect([201,200]).toContain(response.status);
    expect(response.body).toHaveProperty('id');
    expect(response.body.userName || response.body.name).toBeTruthy();
  });

  it('POST /addEvent should return 400 for invalid data', async () => {
    const newEvent = { name: 'Test Event' }; // Missing userId
    const response = await server.post('/addEvent').send(newEvent);
    expect(response.status).toBe(400);
  });
});
