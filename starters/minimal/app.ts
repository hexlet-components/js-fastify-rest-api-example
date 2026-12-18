import Fastify from "fastify";
import addFormats from "ajv-formats";
import glue from "fastify-openapi-glue";
import responseValidator from "@fastify/response-validation";
import specification from "./tsp-output/@typespec/openapi3/openapi.json" with { type: "json" };
import { handlers } from "./handlers.ts";
export async function buildServer() {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  app.setErrorHandler((error, _request, reply) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    const internal = status >= 500;
    reply
      .code(status)
      .type("application/problem+json")
      .send({
        type: internal
          ? "https://example.org/problems/internal"
          : "https://example.org/problems/invalid",
        title: internal ? "Internal Server Error" : "Invalid request",
        status,
        detail: internal ? "The server could not complete the request" : (error as Error).message,
      });
  });
  await app.register(responseValidator, {
    responseStatusCodeValidation: true,
    ajv: {
      coerceTypes: false,
      removeAdditional: false,
      useDefaults: false,
      plugins: [addFormats.default],
    },
  });
  await app.register(glue, { specification, serviceHandlers: handlers });
  await app.ready();
  return app;
}
if (process.argv[1] === import.meta.filename) {
  const app = await buildServer();
  await app.listen({ port: 3000, host: "127.0.0.1" });
  console.log(app.listeningOrigin);
}
