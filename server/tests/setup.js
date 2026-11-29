afterAll(async () => {
  const app = require("../server");
  await app.locals.dbPool.end();
});
