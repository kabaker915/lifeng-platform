import {
  createDatabaseClient,
  createSiteContext,
  requireUser,
  errorResponse,
  BackendError,
} from './_qoder/backend.mjs';
import { createStore } from './store.mjs';
import { createApp } from './app.mjs';

const handle = createApp({
  store: createStore({ db: createDatabaseClient(), BackendError }),
  requireUser,
  BackendError,
});

Deno.serve(async (request) => {
  let context;
  try {
    context = createSiteContext(request);
    return await handle(context);
  } catch (error) {
    return errorResponse(error, context?.requestId);
  }
});
