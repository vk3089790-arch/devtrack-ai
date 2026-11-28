import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAccountOverviewUrl,
  isDifferentAccount,
  parseSectionFromHash,
} from "../lib/dashboard/navigationHelpers.ts";

test("buildAccountOverviewUrl produces clean /dashboard?username=... URL without section hash", () => {
  const url = buildAccountOverviewUrl("vk3089790-arch");
  assert.equal(url, "/dashboard?username=vk3089790-arch");
  assert.equal(url.includes("#"), false);

  assert.equal(
    buildAccountOverviewUrl("  @sapnilbiswas "),
    "/dashboard?username=sapnilbiswas"
  );
  assert.equal(buildAccountOverviewUrl(""), "/dashboard");
});

test("parseSectionFromHash supports direct section links and defaults unknown/empty hashes to overview", () => {
  assert.equal(parseSectionFromHash("#growth-intelligence"), "growth-intelligence");
  assert.equal(parseSectionFromHash("#code-review"), "code-review");
  assert.equal(parseSectionFromHash("#recurring-issues"), "recurring-issues");
  assert.equal(parseSectionFromHash("#overview"), "overview");
  assert.equal(parseSectionFromHash(""), "overview");
  assert.equal(parseSectionFromHash(null), "overview");
  assert.equal(parseSectionFromHash("#unknown-section"), "overview");
});

test("isDifferentAccount detects switches from any section while treating same-handle refresh as same account", () => {
  assert.equal(isDifferentAccount("sapnilbiswas", "vk3089790-arch"), true);
  assert.equal(isDifferentAccount("sapnilbiswas", "@SapnilBiswas"), false);
  assert.equal(isDifferentAccount(null, "vk3089790-arch"), true);
});
