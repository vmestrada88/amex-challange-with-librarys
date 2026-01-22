const { fastify, listenMock } = require('./app');

fastify.listen({ port: 3000 }, (err) => {
  listenMock();
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
});
