import assert from "node:assert/strict";
import test from "node:test";

import { handler } from "../netlify/functions/resources.js";
import { RESOURCE_PROMPTS } from "../netlify/lib/resource-prompts.js";

// Runs the real handler with Supabase and Resend stubbed, and returns the email it would send.
async function requestEmail(slug, name = "Ana") {
  const realFetch = globalThis.fetch;
  const env = { ...process.env };
  Object.assign(process.env, {
    SUPABASE_URL: "https://db.test",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    RESEND_API_KEY: "test",
  });
  let email;
  globalThis.fetch = async (url, options = {}) => {
    const reply = (body) => new Response(JSON.stringify(body), { status: 200 });
    if (url === "https://api.resend.com/emails") {
      email = JSON.parse(options.body);
      return reply({ id: "email-1" });
    }
    assert.ok(url.startsWith("https://db.test/"), `unexpected request: ${url}`);
    if (url.includes("/content_resources?")) return reply([{ id: "r1", slug, title: "Recurso", file_path: "a.zip" }]);
    if (url.includes("/object/sign/")) return reply({ signedURL: "/signed/a.zip?token=t" });
    if (options.method === "POST") return reply([{ id: "q1" }]);
    return reply([]);
  };
  try {
    const response = await handler({
      httpMethod: "POST",
      queryStringParameters: { slug },
      body: JSON.stringify({ name, email: "ana@example.com" }),
    });
    assert.equal(response.statusCode, 200);
    return email;
  } finally {
    globalThis.fetch = realFetch;
    process.env = env;
  }
}

test("the cinematic web email carries the download link and every prompt", async () => {
  const slug = "web-cinematografica-scroll";
  const email = await requestEmail(slug);
  assert.match(email.html, /https:\/\/db\.test\/storage\/v1\/signed\/a\.zip/);
  for (const { title, note, prompt } of RESOURCE_PROMPTS[slug].prompts) {
    assert.ok(email.html.includes(title), title);
    assert.ok(email.text.includes(prompt ?? note), title);
  }
  assert.doesNotMatch(email.html + email.text, /undefined/);
  // Gmail clips messages over 102 KB.
  assert.ok(Buffer.byteLength(email.html) < 100_000);
});

test("resources without prompts keep the plain email, and names are escaped", async () => {
  const email = await requestEmail("skill-aeo-claude", "<b>Ana</b>");
  assert.doesNotMatch(email.html, /Los prompts/);
  assert.doesNotMatch(email.text, /PROMPTS/);
  assert.match(email.html, /&lt;b&gt;Ana/);
});
