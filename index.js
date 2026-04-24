/**
 * Quiz Leaderboard System
 * -----------------------
 * Bajaj Finserv Health — Internship Assignment
 *
 * Flow:
 *  1. Poll the validator API 10 times (poll 0–9) with a 5-second delay between each.
 *  2. Collect all API responses.
 *  3. Deduplicate events using the composite key (roundId + participant).
 *  4. Aggregate scores per participant.
 *  5. Generate a leaderboard sorted by totalScore (descending).
 *  6. Compute the total score across all users.
 *  7. Submit the leaderboard once.
 */

const https = require("https");

// ─── Configuration ──────────────────────────────────────────────────────────────
const REG_NO = process.env.REG_NO || "RA2211003010789"; // <-- change this to your registration number
const BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";
const POLL_COUNT = 10;
const POLL_DELAY_MS = 5000; // 5 seconds between polls

// ─── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Make an HTTPS GET request and return the parsed JSON body.
 */
function httpGet(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (err) {
            reject(new Error(`Failed to parse response: ${data}`));
          }
        });
      })
      .on("error", reject);
  });
}

/**
 * Make an HTTPS POST request with a JSON body and return the parsed JSON response.
 */
function httpPost(url, body) {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify(body);
    const parsed = new URL(url);

    const options = {
      hostname: parsed.hostname,
      path: parsed.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(bodyStr),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error(`Failed to parse response: ${data}`));
        }
      });
    });

    req.on("error", reject);
    req.write(bodyStr);
    req.end();
  });
}

/**
 * Wait for the specified number of milliseconds.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Main Logic ─────────────────────────────────────────────────────────────────

async function main() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("  Quiz Leaderboard System");
  console.log(`  Registration No: ${REG_NO}`);
  console.log("═══════════════════════════════════════════════════════════\n");

  // ── Step 1 & 2: Poll the API 10 times and collect all events ──────────────
  const allEvents = []; // raw events from all polls

  for (let poll = 0; poll < POLL_COUNT; poll++) {
    const url = `${BASE_URL}/quiz/messages?regNo=${encodeURIComponent(REG_NO)}&poll=${poll}`;
    console.log(`[Poll ${poll}] Fetching...`);

    try {
      const response = await httpGet(url);
      const events = response.events || [];
      console.log(`[Poll ${poll}] Received ${events.length} events (pollIndex: ${response.pollIndex})`);
      allEvents.push(...events);
    } catch (err) {
      console.error(`[Poll ${poll}] Error: ${err.message}`);
    }

    // Wait 5 seconds before the next poll (skip delay after the last poll)
    if (poll < POLL_COUNT - 1) {
      console.log(`  ⏳ Waiting ${POLL_DELAY_MS / 1000}s before next poll...\n`);
      await sleep(POLL_DELAY_MS);
    }
  }

  console.log(`\n── Total raw events collected: ${allEvents.length} ──\n`);

  // ── Step 3: Deduplicate using (roundId + participant) ─────────────────────
  const seen = new Set();
  const uniqueEvents = [];

  for (const event of allEvents) {
    const key = `${event.roundId}|${event.participant}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueEvents.push(event);
    }
  }

  console.log(`── Unique events after deduplication: ${uniqueEvents.length} ──\n`);

  // ── Step 4: Aggregate scores per participant ──────────────────────────────
  const scoreMap = {};

  for (const event of uniqueEvents) {
    if (!scoreMap[event.participant]) {
      scoreMap[event.participant] = 0;
    }
    scoreMap[event.participant] += event.score;
  }

  // ── Step 5: Generate leaderboard sorted by totalScore (descending) ────────
  const leaderboard = Object.entries(scoreMap)
    .map(([participant, totalScore]) => ({ participant, totalScore }))
    .sort((a, b) => b.totalScore - a.totalScore);

  // ── Step 6: Compute total score across all users ──────────────────────────
  const totalScore = leaderboard.reduce((sum, entry) => sum + entry.totalScore, 0);

  console.log("── Leaderboard ──");
  console.log("┌──────┬────────────────────┬────────────┐");
  console.log("│ Rank │ Participant        │ Score      │");
  console.log("├──────┼────────────────────┼────────────┤");
  leaderboard.forEach((entry, i) => {
    const rank = String(i + 1).padStart(4);
    const name = entry.participant.padEnd(18);
    const score = String(entry.totalScore).padStart(10);
    console.log(`│ ${rank} │ ${name} │ ${score} │`);
  });
  console.log("└──────┴────────────────────┴────────────┘");
  console.log(`\n  Total Score (all users): ${totalScore}\n`);

  // ── Step 7: Submit leaderboard ────────────────────────────────────────────
  const submitUrl = `${BASE_URL}/quiz/submit`;
  const submitBody = {
    regNo: REG_NO,
    leaderboard: leaderboard,
  };

  console.log("── Submitting leaderboard... ──\n");
  console.log("Request body:");
  console.log(JSON.stringify(submitBody, null, 2));
  console.log();

  try {
    const result = await httpPost(submitUrl, submitBody);
    console.log("── Submission Response ──");
    console.log(JSON.stringify(result, null, 2));

    if (result.isCorrect === true) {
      console.log("\n✅ SUCCESS — Leaderboard is correct!");
    } else if (result.isCorrect === false) {
      console.log("\n❌ INCORRECT — Please review deduplication logic.");
      console.log(`   Submitted total: ${result.submittedTotal}`);
      console.log(`   Expected total:  ${result.expectedTotal}`);
    } else {
      // API may not return isCorrect; just show the response
      console.log(`\n📋 Submission recorded.`);
      console.log(`   Submitted total: ${result.submittedTotal}`);
      console.log(`   Attempt count:   ${result.attemptCount}`);
    }
  } catch (err) {
    console.error(`Submission failed: ${err.message}`);
  }
}

main().catch(console.error);
