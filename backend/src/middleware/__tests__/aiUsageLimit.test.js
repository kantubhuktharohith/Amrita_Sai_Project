import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getMockInterviewUsage,
  limitMockInterviewStart,
  limitMockInterviewAiCall,
} from "../mockInterviewLimit.js";
import {
  getResumeAnalyzerUsage,
  checkResumeAnalyzerLimit,
  recordResumeAnalyzerSuccess,
} from "../resumeAnalyzerLimit.js";

function createMockRes() {
  const headers = {};
  const state = { statusCode: 200, body: null };
  return {
    headers,
    state,
    setHeader(name, value) {
      headers[name] = value;
    },
    status(code) {
      state.statusCode = code;
      return this;
    },
    json(payload) {
      state.body = payload;
      return this;
    },
  };
}

describe("mockInterviewLimit (current behavior)", () => {
  it("tracks sessions and calls up to env limits and returns 429 with Retry-After", async () => {
    const prevServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevSessions = process.env.MOCK_INTERVIEW_YEARLY_LIMIT;
    const prevCalls = process.env.MOCK_INTERVIEW_YEARLY_CALL_LIMIT;
    process.env.SUPABASE_SERVICE_ROLE_KEY = "";
    process.env.MOCK_INTERVIEW_YEARLY_LIMIT = "2";
    process.env.MOCK_INTERVIEW_YEARLY_CALL_LIMIT = "3";

    try {
      const req = { user: { id: `test-mi-${Date.now()}-${Math.random()}` } };

      const initial = await getMockInterviewUsage(req);
      assert.equal(initial.period, "year");
      assert.equal(initial.sessionsUsed, 0);
      assert.equal(initial.sessionsLimit, 2);
      assert.equal(initial.remainingSessions, 2);
      assert.equal(initial.callsUsed, 0);
      assert.equal(initial.callsLimit, 3);
      assert.equal(initial.remainingCalls, 3);
      assert.ok(Number.isFinite(Date.parse(initial.resetsAt)));

      // Start session 1 -> sessions=1, calls=1
      let nextCalled = false;
      await limitMockInterviewStart(req, createMockRes(), () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);

      // Start session 2 -> sessions=2, calls=2
      nextCalled = false;
      await limitMockInterviewStart(req, createMockRes(), () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);

      // Start session 3 -> blocked with 429
      const res3 = createMockRes();
      nextCalled = false;
      await limitMockInterviewStart(req, res3, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res3.state.statusCode, 429);
      assert.equal(res3.state.body.success, false);
      assert.match(res3.state.body.error, /Yearly mock interview limit reached \(2\/year\)/);
      assert.ok(Number(res3.headers["Retry-After"]) >= 1);

      // AI call 3 -> allowed (calls=3)
      nextCalled = false;
      await limitMockInterviewAiCall(req, createMockRes(), () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);

      // AI call 4 -> blocked with 429
      const res4 = createMockRes();
      nextCalled = false;
      await limitMockInterviewAiCall(req, res4, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res4.state.statusCode, 429);
      assert.equal(res4.state.body.success, false);
      assert.match(
        res4.state.body.error,
        /Yearly AI interview interaction limit reached \(3\/year\)/
      );
      assert.ok(Number(res4.headers["Retry-After"]) >= 1);

      const final = await getMockInterviewUsage(req);
      assert.equal(final.sessionsUsed, 2);
      assert.equal(final.remainingSessions, 0);
      assert.equal(final.callsUsed, 3);
      assert.equal(final.remainingCalls, 0);
    } finally {
      if (prevServiceRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevServiceRole;
      if (prevSessions === undefined) delete process.env.MOCK_INTERVIEW_YEARLY_LIMIT;
      else process.env.MOCK_INTERVIEW_YEARLY_LIMIT = prevSessions;
      if (prevCalls === undefined) delete process.env.MOCK_INTERVIEW_YEARLY_CALL_LIMIT;
      else process.env.MOCK_INTERVIEW_YEARLY_CALL_LIMIT = prevCalls;
    }
  });
});

describe("resumeAnalyzerLimit (current behavior)", () => {
  it("tracks weekly usage, records success metadata, and returns 429 with usage payload", async () => {
    const prevServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const prevLimit = process.env.RESUME_ANALYZER_WEEKLY_LIMIT;
    process.env.SUPABASE_SERVICE_ROLE_KEY = "";
    process.env.RESUME_ANALYZER_WEEKLY_LIMIT = "1";

    try {
      const req = { user: { id: `test-ra-${Date.now()}-${Math.random()}` } };

      const initial = await getResumeAnalyzerUsage(req);
      assert.equal(initial.period, "week");
      assert.equal(initial.used, 0);
      assert.equal(initial.limit, 1);
      assert.equal(initial.remaining, 1);
      assert.equal(initial.lastFileName, "");
      assert.equal(initial.lastAnalyzedAt, null);
      assert.equal(initial.lastAnalysis, null);

      let nextCalled = false;
      await checkResumeAnalyzerLimit(req, createMockRes(), () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);

      const recorded = await recordResumeAnalyzerSuccess(req, {
        fileName: "a".repeat(200),
        analysis: { score: 88 },
      });
      assert.equal(recorded.used, 1);
      assert.equal(recorded.remaining, 0);
      assert.equal(recorded.lastFileName.length, 160);
      assert.ok(Number.isFinite(Date.parse(recorded.lastAnalyzedAt)));
      assert.deepEqual(recorded.lastAnalysis, { score: 88 });

      const blockedRes = createMockRes();
      nextCalled = false;
      await checkResumeAnalyzerLimit(req, blockedRes, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(blockedRes.state.statusCode, 429);
      assert.equal(blockedRes.state.body.success, false);
      assert.match(blockedRes.state.body.error, /Weekly resume analysis limit reached \(1\/week\)/);
      assert.ok(Number(blockedRes.headers["Retry-After"]) >= 1);
      assert.equal(blockedRes.state.body.usage.used, 1);
      assert.equal(blockedRes.state.body.usage.remaining, 0);
    } finally {
      if (prevServiceRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevServiceRole;
      if (prevLimit === undefined) delete process.env.RESUME_ANALYZER_WEEKLY_LIMIT;
      else process.env.RESUME_ANALYZER_WEEKLY_LIMIT = prevLimit;
    }
  });
});
