# Quiz Leaderboard System

A Node.js application that consumes quiz API responses, deduplicates data, aggregates scores, and generates a correct leaderboard.

## Problem Statement

This application simulates a real-world backend integration problem where:
- A validator API serves quiz scores across multiple rounds for multiple participants
- The same data may appear across multiple API polls (duplicate responses)
- The challenge is to correctly deduplicate, aggregate, and submit the final leaderboard

## How It Works

### Flow

1. **Poll the API** — Calls the quiz API 10 times (`poll=0` to `poll=9`) with a mandatory 5-second delay between each request.
2. **Collect Responses** — Gathers all events from every poll response.
3. **Deduplicate** — Removes duplicate events using the composite key `(roundId + participant)`. This ensures that even if the same score appears in multiple polls, it is only counted once.
4. **Aggregate Scores** — Sums the scores per participant across all unique rounds.
5. **Generate Leaderboard** — Sorts participants by their total score in descending order.
6. **Compute Total** — Calculates the combined total score of all participants.
7. **Submit** — Sends the final leaderboard to the validator API in a single POST request.

### Deduplication Strategy

In distributed systems, the same event can be delivered multiple times. This application handles it by:

```
Key = roundId + "|" + participant
```

A `Set` tracks all seen keys. If an event's key has already been seen, it is skipped.

| Scenario | Action |
|----------|--------|
| Poll 1 → `R1, Alice, +10` | ✅ Added (new key) |
| Poll 3 → `R1, Alice, +10` | ❌ Skipped (duplicate key) |
| Poll 5 → `R2, Alice, +15` | ✅ Added (different round) |

## Setup & Running

### Prerequisites

- **Node.js** (v14 or higher)

### Installation

```bash
git clone https://github.com/your-username/your-repo.git
cd your-repo
```

No external dependencies are required — the application uses only Node.js built-in modules (`https`).

### Configuration

Set your registration number by editing the `REG_NO` constant in `index.js`, or pass it as an environment variable:

```bash
export REG_NO="YOUR_REG_NO"
```

### Run

```bash
npm start
# or
node index.js
```

The application will:
1. Poll the API 10 times (takes ~45 seconds due to mandatory delays)
2. Display the deduplicated leaderboard in a formatted table
3. Submit the result and show whether it was correct

### Sample Output

```
═══════════════════════════════════════════════════════════
  Quiz Leaderboard System
  Registration No: RA2211003010789
═══════════════════════════════════════════════════════════

[Poll 0] Fetching...
[Poll 0] Received 5 events (setId: SET_1)
  ⏳ Waiting 5s before next poll...

...

── Leaderboard ──
┌──────┬────────────────────┬────────────┐
│ Rank │ Participant        │ Score      │
├──────┼────────────────────┼────────────┤
│    1 │ Alice              │        100 │
│    2 │ Bob                │         80 │
└──────┴────────────────────┴────────────┘

  Total Score (all users): 180

── Submitting leaderboard... ──
── Submission Response ──
{
  "isCorrect": true,
  "message": "Correct!"
}

✅ SUCCESS — Leaderboard is correct!
```

## API Details

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/quiz/messages` | GET | Fetch quiz events for a poll index |
| `/quiz/submit` | POST | Submit the final leaderboard |

**Base URL:** `https://devapigw.vidalhealthtpa.com/srm-quiz-task`

## Tech Stack

- **Runtime:** Node.js
- **HTTP:** Native `https` module (zero dependencies)
- **Language:** JavaScript (CommonJS)

## Project Structure

```
.
├── index.js        # Main application logic
├── package.json    # Project metadata and scripts
└── README.md       # This file
```

## License

ISC
