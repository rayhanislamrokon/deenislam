const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { ObjectId } = require("mongodb");
const { memoryCollection } = require("../test-support/memory-collection");
const { createIslamicQuestionsRouter } = require("./islamic-questions");

test("only the asker can read private replies and the public API serves the anonymous copy", async () => {
  const owner = new ObjectId(), other = new ObjectId();
  const users = memoryCollection([{ _id: owner }, { _id: other }]);
  const questions = memoryCollection();
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    if (req.get("x-test-admin") === "reviewer") req.admin = { adminRole: "admin", permissions: ["islamic_questions.manage"] };
    if (req.get("x-test-admin") === "unassigned") req.admin = { adminRole: "admin", permissions: [] };
    next();
  });
  app.use(createIslamicQuestionsRouter(() => questions, () => users, req => {
    const id = req.get("x-test-user");
    return ObjectId.isValid(id) ? new ObjectId(id) : null;
  }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  const root = "/api/islamic-questions";
  const inbox = "/api/admin/islamic-questions";
  async function call(path, method = "GET", body, headers = {}) {
    const response = await fetch("http://127.0.0.1:" + server.address().port + path, {
      method, headers: { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }
  const ownerHeaders = { "x-test-user": String(owner) };
  const otherHeaders = { "x-test-user": String(other) };
  const reviewer = { "x-test-admin": "reviewer" };
  try {
    assert.equal((await call(root, "POST", { question: "A private Islamic question" })).status, 401);
    const created = await call(root, "POST", { question: "Private question from person@example.test" }, ownerHeaders);
    assert.equal(created.status, 201);
    const path = inbox + "/" + created.body.data.id;
    assert.deepEqual((await call(root + "/mine", "GET", undefined, otherHeaders)).body.data, []);
    assert.deepEqual((await call(root + "/public")).body.data, []);
    assert.equal((await call(inbox, "GET", undefined, { "x-test-admin": "unassigned" })).status, 403);
    assert.equal((await call(path, "PATCH", { answer: "A private reply", revision: 1 }, reviewer)).status, 200);
    assert.equal((await call(root + "/mine", "GET", undefined, ownerHeaders)).body.data[0].answer, "A private reply");
    assert.deepEqual((await call(root + "/public")).body.data, []);
    const publication = { answer: "A private reply", revision: 2, published: true, anonymized: true, publicQuestion: "The anonymous question", publicAnswer: "The anonymous answer" };
    assert.equal((await call(path, "PATCH", { ...publication, publicQuestion: "person@example.test" }, reviewer)).status, 400);
    assert.equal((await call(path, "PATCH", publication, reviewer)).status, 200);
    assert.deepEqual((await call(root + "/public")).body.data, [{
      id: created.body.data.id, question: publication.publicQuestion, answer: publication.publicAnswer,
    }]);
    assert.equal((await call(path, "PATCH", publication, reviewer)).status, 409);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
