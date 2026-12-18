import assert from "node:assert/strict";
import { test } from "node:test";
import { buildServer } from "../starters/minimal/app.ts";
import { handlers } from "../starters/minimal/handlers.ts";

test("minimal distinguishes invalid input from an internal failure", async (t) => {
  t.mock.method(handlers, "getCourse", async () => {
    throw new Error("Private error details");
  });
  const app = await buildServer();
  t.after(() => app.close());

  const invalid = await app.inject("/courses/0");
  assert.equal(invalid.statusCode, 400);
  assert.equal(invalid.json().type, "https://example.org/problems/invalid");
  assert.equal(invalid.json().title, "Invalid request");

  const failure = await app.inject("/courses/1");
  assert.equal(failure.statusCode, 500);
  assert.match(String(failure.headers["content-type"]), /^application\/problem\+json/);
  assert.deepEqual(failure.json(), {
    type: "https://example.org/problems/internal",
    title: "Internal Server Error",
    status: 500,
    detail: "The server could not complete the request",
  });
});
