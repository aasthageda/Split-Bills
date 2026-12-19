const app = require('./src/app');
const { env, validateEnv } = require('./src/config/env');
const { connectDB } = require('./src/config/db');

async function startServer() {
  validateEnv({ requireJwt: true });
  await connectDB(env.mongoUri);

  app.listen(env.port, () => {
    console.log(`INT-03 Split Bills API listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
