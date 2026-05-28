import app from "./app";
import { logger } from "./lib/logger";
import { reindexAll } from "./lib/search/reindex";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Re-index all existing items so search and inventory are populated
  // immediately after startup. New items are indexed incrementally.
  reindexAll({ info: (obj, msg) => logger.info(obj, msg) }).catch((e) => {
    logger.error({ err: e }, "Startup re-index failed");
  });
});
