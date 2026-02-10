const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// GitHub Issue Summarizer Endpoint
app.post('/api/summarize-issue', async (req, res) => {
  try {
    const { repo, issue_number, github_token } = req.body;

    // Validate required parameters
    if (!repo || !issue_number) {
      return res.status(400).json({
        error: 'Missing required parameters: repo (owner/repo) and issue_number'
      });
    }

    // Validate repo format (owner/repo)
    if (!repo.includes('/')) {
      return res.status(400).json({
        error: 'Invalid repo format. Use: owner/repo (e.g., facebook/react)'
      });
    }

    // Build auth headers
    const [owner, repoName] = repo.split('/');
    const headers = buildHeaders(github_token);
    const issueUrl = `https://api.github.com/repos/${owner}/${repoName}/issues/${issue_number}`;
    
    const issueResponse = await axios.get(issueUrl, { headers, timeout: 8000 });

    const issue = issueResponse.data;

    // Fetch comments (first 10 for summary)
    let commentsSummary = '';
    if (issue.comments > 0) {
      const commentsUrl = `${issueUrl}/comments?per_page=10`;
      const commentsResponse = await axios.get(commentsUrl, { headers, timeout: 5000 });

      const comments = commentsResponse.data;
      commentsSummary = summarizeComments(comments);
    }

    // Build compact summary (must stay under 2000 chars for Join39)
    const labels = issue.labels.map(l => l.name);
    const participants = getParticipants(issue, commentsSummary);
    const summary = {
      title: truncateText(issue.title, 100),
      state: issue.state,
      number: issue.number,
      author: issue.user.login,
      created: formatDate(issue.created_at),
      url: issue.html_url,
      body: truncateText(issue.body || 'No description.', 200),
      labels: labels.slice(0, 5),
      comments: issue.comments,
      participants: participants.slice(0, 4),
      category: categorizeIssue(issue, labels),
      status: generateStatusSummary(issue.state, issue.comments, issue.closed_at)
    };

    // Enforce 2000 char limit
    const response = JSON.stringify(summary);
    if (response.length > 1900) {
      summary.body = truncateText(summary.body, 100);
    }

    res.json(summary);

  } catch (error) {
    console.error('Error fetching issue:', error.message);
    
    if (error.response?.status === 404) {
      return res.status(404).json({
        error: 'Issue not found. Check the repo name and issue number.'
      });
    }
    
    if (error.response?.status === 403) {
      return res.status(429).json({
        error: 'GitHub API rate limit exceeded. Try again later or provide a github_token for higher limits.'
      });
    }

    if (error.response?.status === 401) {
      return res.status(401).json({
        error: 'Invalid GitHub token. Check your personal access token.'
      });
    }

    res.status(500).json({
      error: 'Failed to fetch issue details. Please try again later.'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Helper functions
function buildHeaders(token) {
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'Join39-GitHub-Summarizer'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function truncateText(text, maxLength) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

function formatDate(dateString) {
  if (!dateString) return null;
  const date = new Date(dateString);
  return date.toISOString().split('T')[0];
}

function summarizeComments(comments) {
  if (!comments || comments.length === 0) return '';
  return comments.map(c => `${c.user.login}: ${truncateText(c.body, 100)}`).join('\n');
}

function getParticipants(issue, commentsSummary) {
  const participants = new Set();
  participants.add(issue.user.login);
  
  // Extract usernames from comments summary
  if (commentsSummary) {
    const matches = commentsSummary.match(/^(\w+):/gm);
    if (matches) {
      matches.forEach(m => participants.add(m.replace(':', '')));
    }
  }
  
  return Array.from(participants).slice(0, 5);
}

function categorizeIssue(issue, labels) {
  const labelSet = labels.map(l => l.toLowerCase());
  const isPR = !!issue.pull_request;

  // Prioritize labels (most reliable signal)
  if (labelSet.some(l => l.includes('bug') || l.includes('defect'))) return 'bug';
  if (labelSet.some(l => l.includes('feature') || l.includes('enhancement'))) return 'feature';
  if (labelSet.some(l => l.includes('question') || l.includes('help'))) return 'question';
  if (labelSet.some(l => l.includes('docs') || l.includes('documentation'))) return 'docs';
  if (isPR) return 'pull_request';

  // Fallback: check title
  const title = issue.title.toLowerCase();
  if (title.includes('bug') || title.includes('fix') || title.includes('error')) return 'bug';
  if (title.includes('feature') || title.includes('add') || title.includes('request')) return 'feature';
  if (title.startsWith('question') || title.includes('how to')) return 'question';

  return 'discussion';
}

function generateStatusSummary(state, commentCount, closedAt) {
  if (state === 'closed') {
    const closedDate = closedAt ? formatDate(closedAt) : 'recently';
    return `Issue was closed on ${closedDate}. Resolution reached after ${commentCount} comments.`;
  }
  
  if (commentCount === 0) {
    return 'Issue is open but has no comments yet. Awaiting community response.';
  } else if (commentCount < 5) {
    return `Issue is open with ${commentCount} comments. Early stage discussion.`;
  } else {
    return `Issue is open with ${commentCount} comments. Active discussion ongoing.`;
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`GitHub Issue Summarizer running on port ${PORT}`);
});
