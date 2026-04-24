# Quiz Leaderboard System

**Bajaj Finserv Health — JAVA Qualifier — SRM**

A Java application that consumes quiz API responses from a validator, deduplicates data, aggregates scores, generates a leaderboard, and submits the result.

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

In distributed systems, the same event can be delivered multiple times. This application handles it using a `HashSet` to track composite keys:

```
Key = roundId + "|" + participant
```

| Scenario | Action |
|----------|--------|
| Poll 1 → `R1, Alice, +10` | ✅ Added (new key) |
| Poll 3 → `R1, Alice, +10` | ❌ Skipped (duplicate key) |
| Poll 5 → `R2, Alice, +15` | ✅ Added (different round) |

## Setup & Running

### Prerequisites

- **Java JDK 11+** (tested with OpenJDK 23)

### Clone

```bash
git clone https://github.com/your-username/bajaj-quiz-leaderboard.git
cd bajaj-quiz-leaderboard
```

### Compile & Run

```bash
javac QuizLeaderboard.java
java QuizLeaderboard
```

No external dependencies or build tools required — uses only JDK built-in classes (`java.net.HttpURLConnection`, `java.util.*`).

### Configuration

To change the registration number, edit the `REG_NO` constant in `QuizLeaderboard.java` (line 24):

```java
private static final String REG_NO = "RA2311003011950";
```

### Sample Output

```
═══════════════════════════════════════════════════════════
  Quiz Leaderboard System (Java)
  Registration No: RA2311003011950
═══════════════════════════════════════════════════════════

[Poll 0] Fetching...
[Poll 0] Received 2 events (pollIndex: 0)
  ⏳ Waiting 5s before next poll...

...

── Leaderboard ──
┌──────┬────────────────────┬────────────┐
│ Rank │ Participant        │ Score      │
├──────┼────────────────────┼────────────┤
│    1 │ Bob                │        295 │
│    2 │ Alice              │        280 │
│    3 │ Charlie            │        260 │
└──────┴────────────────────┴────────────┘

  Total Score (all users): 835

── Submitting leaderboard... ──

── Submission Response ──
{"regNo":"RA2311003011950","totalPollsMade":10,"submittedTotal":835,"attemptCount":1}

📋 Submission recorded successfully.
```

## API Details

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/quiz/messages?regNo=<REG_NO>&poll=<0-9>` | GET | Fetch quiz events for a poll index |
| `/quiz/submit` | POST | Submit the final leaderboard |

**Base URL:** `https://devapigw.vidalhealthtpa.com/srm-quiz-task`

## Tech Stack

- **Language:** Java
- **HTTP:** `java.net.HttpURLConnection` (zero external dependencies)
- **JSON Parsing:** Custom lightweight parser (no Jackson/Gson needed)

## Project Structure

```
.
├── QuizLeaderboard.java   # Main application logic (single file)
├── README.md              # This file
└── .gitignore             # Git ignore rules
```

## License

ISC
