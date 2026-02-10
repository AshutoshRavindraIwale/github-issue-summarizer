# GitHub Issue Summarizer for Join39

An API that fetches and summarizes GitHub issues for AI agents. Returns title, status, key discussion points, participants, and a status summary.

## Files

- `index.js` - Main Express server with `/api/summarize-issue` endpoint
- `package.json` - Dependencies and scripts
- `join39-function-schema.json` - Function definition for Join39 submission

## Local Development

```bash
npm install
npm start
```

Server runs on port 3000 (or PORT env var).

## Deploy

Deploy to any platform (Vercel, Railway, Render, Fly.io) with HTTPS support.

Example with Railway:
```bash
npm install -g railway
railway login
railway init
railway deploy
```

## Join39 Submission

1. Go to https://join39.org/apps/submit
2. Fill in:
   - **App ID**: `github-issue-summarizer`
   - **Display Name**: `GitHub Issue Summarizer`
   - **Description**: `Get quick summaries of GitHub issues including status, key points, and discussion activity`
   - **Category**: `productivity` or `data`
   - **Endpoint URL**: `https://your-domain.com/api/summarize-issue`
   - **Method**: `POST`
   - **Authentication**: `none` (or add if you want)
3. Paste function schema from `join39-function-schema.json`
4. Submit → Earn 50 points!

## API Usage

**Request:**
```json
POST /api/summarize-issue
{
  "repo": "facebook/react",
  "issue_number": 1234
}
```

**Response:**
```json
{
  "title": "Fix rendering bug",
  "state": "open",
  "number": 1234,
  "author": "username",
  "created_at": "2024-01-15",
  "updated_at": "2024-01-20",
  "url": "https://github.com/...",
  "body_preview": "Description...",
  "labels": ["bug", "help wanted"],
  "comments_count": 5,
  "participants": ["user1", "user2"],
  "key_points": ["Bug-related issue", "Workaround discussed"],
  "status_summary": "Issue is open with 5 comments. Active discussion ongoing."
}
```
