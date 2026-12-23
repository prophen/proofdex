// node --conditions=react-server --test mindcase.test.mjs (Node 22.18+)
import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchMindcaseProfile,
  fetchMindcaseTweets,
  fetchMindcaseGitHubRepos,
  parseXPost,
} from "./src/lib/mindcase.ts";

const handle = "pixel_builder";

function stub(t, ...responses) {
  const previous = process.env.MINDCASE_API_KEY;
  process.env.MINDCASE_API_KEY = "fixture";
  t.after(() => {
    if (previous === undefined) delete process.env.MINDCASE_API_KEY;
    else process.env.MINDCASE_API_KEY = previous;
  });
  return t.mock.method(globalThis, "fetch", async () => Response.json(responses.shift()));
}

function checkRun(mock, agent, params) {
  const [url, init] = mock.mock.calls[0].arguments;
  assert.equal(url, `https://api.mindcase.co/v1/data/${agent}/run?wait=true`);
  assert.equal(init.method, "POST");
  assert.equal(init.headers.Authorization, "Bearer fixture");
  assert.deepEqual(JSON.parse(init.body), { params });
}

test("profile maps documented fields, including explicit zero and false", async (t) => {
  const row = {
    username: "@Pixel_Builder", displayName: "Pixel", bio: "Draws",
    profilePicture: "https://example.invalid/avatar", followers: 12, following: 3,
    tweets: 0, tweetCount: 7, blueVerified: false, verified: true,
    location: "Moon", website: "https://example.invalid",
  };
  const mock = stub(t, { status: "completed", data: [row] });
  assert.deepEqual(await fetchMindcaseProfile(handle), {
    username: "Pixel_Builder", displayName: "Pixel", bio: "Draws",
    avatarUrl: row.profilePicture, followers: 12, following: 3, tweetCount: 0,
    verified: false, location: "Moon", website: row.website,
  });
  checkRun(mock, "twitter/profiles", { inputs: [handle], maxResults: 1 });
});

test("an unrelated or missing profile cannot be attributed to the handle", async (t) => {
  stub(t, { status: "completed", data: [{ username: "docs_wizard" }] },
    { status: "completed", data: [] });
  await assert.rejects(fetchMindcaseProfile(handle), /No matching/);
  await assert.rejects(fetchMindcaseProfile(handle), /No matching/);
});

test("tweet metrics and dates come from the timeline, not the mint time", async (t) => {
  const postedDate = "2026-01-02T03:04:05Z";
  const mock = stub(t, { status: "completed", data: [
    { tweetId: "123", tweetText: "Painted!", postedDate,
      likes: 2, retweets: 3, replies: 4, views: 12, isReply: true },
    { tweetText: "   " },
  ] });
  assert.deepEqual(await fetchMindcaseTweets(handle), [
    { id: "123", text: "Painted!", postedAt: postedDate,
      likes: 2, retweets: 3, replies: 4, views: 12, isReply: true },
  ]);
  assert.equal(parseXPost({ tweetText: "Undated" }).postedAt, "");
  checkRun(mock, "twitter/tweets", { inputs: handle, maxResults: 36 });
});

test("repository search keeps only owned rows, with owner/name fallback", async (t) => {
  const row = { name: "paint", owner: "Pixel", description: "Sketch",
    url: "https://example.invalid/Pixel/paint", stars: 1, language: "CSS",
    updatedAt: "2026-01-01T00:00:00Z" };
  const mock = stub(t, { status: "completed", data: [
    row, { fullName: "other/paint" }, { fullName: "pixel/ink" },
  ] });
  const repos = await fetchMindcaseGitHubRepos("pixel");
  assert.deepEqual(repos.map(r => r.fullName), ["Pixel/paint", "pixel/ink"]);
  assert.deepEqual(repos[0], { name: "paint", fullName: "Pixel/paint",
    description: "Sketch", url: row.url, stars: 1, language: "CSS", updatedAt: row.updatedAt });
  checkRun(mock, "github/repositories", {
    query: "user:pixel", sort: "updated", order: "desc", maxResults: 10,
  });
});

test("terminal errors are not successful empty timelines", async (t) => {
  const statuses = ["failed", "cancelled", "rejected_balance"];
  stub(t, ...statuses.map(status => ({ status })), { status: "completed", data: [] });
  for (const status of statuses) {
    await assert.rejects(fetchMindcaseTweets(handle), new RegExp(status));
  }
  assert.deepEqual(await fetchMindcaseTweets(handle), []);
});

test("a running job fetches results without starting another run", async (t) => {
  const mock = stub(t, { status: "running", job_id: "fiction" },
    { status: "completed", data: [{ tweetText: "Done" }] });
  assert.equal((await fetchMindcaseTweets(handle))[0].text, "Done");
  assert.equal(mock.mock.calls[1].arguments[0], "https://api.mindcase.co/v1/jobs/fiction/results");
});
