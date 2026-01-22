require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const listenMock = require('../mock-server');
const axios = require('axios');

// Simple in-memory axios request/response log
const axiosLogs = [];
const MAX_LOGS = 50;

// Helper to truncate bodies for logs
function truncate(obj, max = 200) {
  try {
    const str = typeof obj === 'string' ? obj : JSON.stringify(obj);
    if (str.length > max) return str.slice(0, max) + '...';
    return str;
  } catch (e) {
    return '[unserializable]';
  }
}

axios.interceptors.request.use((config) => {
  config.metadata = { startTime: new Date() };
  axiosLogs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
    type: 'request',
    method: (config.method || 'GET').toUpperCase(),
    url: config.url,
    data: truncate(config.data),
    headers: config.headers,
    timestamp: new Date().toISOString(),
  });
  if (axiosLogs.length > MAX_LOGS) axiosLogs.length = MAX_LOGS;
  return config;
});

axios.interceptors.response.use(
  (response) => {
    const end = new Date();
    const duration = end - (response.config.metadata?.startTime || end);
    axiosLogs.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      type: 'response',
      method: (response.config.method || 'GET').toUpperCase(),
      url: response.config.url,
      status: response.status,
      duration,
      data: truncate(response.data),
      timestamp: new Date().toISOString(),
    });
    if (axiosLogs.length > MAX_LOGS) axiosLogs.length = MAX_LOGS;
    return response;
  },
  (error) => {
    const cfg = error.config || {};
    const end = new Date();
    const duration = end - (cfg.metadata?.startTime || end);
    axiosLogs.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      type: 'error',
      method: cfg.method ? cfg.method.toUpperCase() : undefined,
      url: cfg.url,
      message: error.message,
      status: error.response?.status,
      duration,
      timestamp: new Date().toISOString(),
    });
    if (axiosLogs.length > MAX_LOGS) axiosLogs.length = MAX_LOGS;
    return Promise.reject(error);
  }
);

const Joi = require('joi');
const opossum = require('opossum');

// Root endpoint
fastify.get('/', async (request, reply) => {
  reply.send({
    name: 'Event Management System API',
    version: '1.0.0',
    endpoints: {
      'GET /getUsers': 'Get all users',
      'GET /getEvents': 'Get all events',
      'GET /getEventsByUserId/:id': 'Get events by user ID',
      'POST /addEvent': 'Add a new event (body: { name: string, userId: string })',
      'POST /addUser': 'Add a new user (body: { name: string, email: string })',
    },
  });
});

// fastify.get('/getUsers', async (request, reply) => {
//     const resp = await fetch('http://event.com/getUsers');
//     const data = await resp.json();
//     reply.send(data);
// });
fastify.get('/getUsers', async (request, reply) => {
  try {
    const resp = await axios.get('http://event.com/getUsers');
    reply.send(resp.data);
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: 'Failed to fetch users' });
  }
});

// fastify.post('/addEvent', async (request, reply) => {
//   try {
//     const resp = await fetch('http://event.com/addEvent', {
//       method: 'POST',
//       body: JSON.stringify({
//         id: new Date().getTime(),
//         ...request.body
//       })
//     });
//     const data = await resp.json();
//     reply.send(data);
//   } catch(err) {
//     reply.error(err);
//   }
// });

const addEventSchema = Joi.object({
  name: Joi.string().required(),
  userId: Joi.string().required(),
});

const addUserSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  language: Joi.string().optional(),
  bio: Joi.string().optional(),
});

// POST /addUser - creates a new user via the mock external service
fastify.post('/addUser', async (request, reply) => {
  const { error } = addUserSchema.validate(request.body);
  if (error) return reply.code(400).send(error.details);

  try {
    const { data } = await axios.post('http://event.com/addUser', request.body);
    return reply.code(201).send(data);
  } catch (err) {
    fastify.log.error(err);
    return reply.code(503).send({ error: 'Failed to add user' });
  }
});

const circuitBreakerOptions = {
  timeout: 3000, // If our function takes longer than 3 seconds, trigger a failure
  errorThresholdPercentage: 50, // When 50% of requests fail, trip the circuit
  resetTimeout: 30000, // After 30 seconds, try again.
};

const addEventFallback = (request, reply) => {
  const errorMessage =
    'External service is unavailable. Please try again later.';
  fastify.log.warn(errorMessage);
  return reply.code(503).send({ error: errorMessage });
};

const addEventAction = async (request) => {
  const { body } = request;
  const newEvent = {
    id: new Date().getTime(),
    ...body,
  };

  const { data } = await axios.post(process.env.EXTERNAL_EVENT_API, newEvent);
  return data;
};

const breaker = new opossum(addEventAction, circuitBreakerOptions);

breaker.fallback(addEventFallback);

fastify.post('/addEvent', async (request, reply) => {
  const { error } = addEventSchema.validate(request.body);
  if (error) {
    return reply.code(400).send(error.details);
  }

  try {
    const data = await breaker.fire(request, reply);
    if (data) {
      reply.send(data);
    }
  } catch (err) {
    fastify.log.error(err);
    if (!reply.sent) {
      reply.code(500).send({ error: 'An unexpected error occurred.' });
    }
  }
});

// fastify.get('/getEvents', async (request, reply) => {
//     const resp = await fetch('http://event.com/getEvents');
//     const data = await resp.json();
//     reply.send(data);
// });
fastify.get('/getEvents', async (request, reply) => {
  try {
    const resp = await axios.get('http://event.com/getEvents');
    reply.send(resp.data);
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: 'Failed to fetch events' });
  }
});

// fastify.get('/getEventsByUserId/:id', async (request, reply) => {
//     const { id } = request.params;
//     const user = await fetch('http://event.com/getUserById/' + id);
//     const userData = await user.json();
//     const userEvents = userData.events;
//     const eventArray = [];

//     for(let i = 0; i < userEvents.length; i++) {
//         const event = await fetch('http://event.com/getEventById/' + userEvents[i]);
//         const eventData = await event.json();
//         eventArray.push(eventData);
//     }
//     reply.send(eventArray);
// });
fastify.get('/getEventsByUserId/:id', async (request, reply) => {
  const { id } = request.params;
  try {
    const userResp = await axios.get(`http://event.com/getUserById/${id}`);
    const user = userResp.data;
    const eventPromises = (user.events || []).map(eventId =>
      axios.get(`http://event.com/getEventById/${eventId}`)
    );
    const eventResponses = await Promise.all(eventPromises);
    const events = eventResponses.map(resp => resp.data);
    reply.send(events);
  } catch (error) {
    fastify.log.error(error);
    reply.code(500).send({ error: 'Failed to fetch events for user' });
  }
});

// axios logs endpoint
fastify.get('/axios/logs', async (request, reply) => {
  const limit = Math.min(50, parseInt(request.query.limit || '20', 10));
  reply.send(axiosLogs.slice(0, limit));
});

module.exports = { fastify, listenMock };
