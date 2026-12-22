const mongoose = require('mongoose');
const app = require('./src/app');
const { env, validateEnv } = require('./src/config/env');

async function startServer() {
  validateEnv({ requireJwt: true });
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

  app.listen(env.port, () => {
    console.log(`Split Bills API listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
