#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000003": {
      "status": 200,
      "body": {
        "data": {
          "id": "2060000000000000003",
          "text": "Field notes on keeping agent runs honest. Write the expected result before the run, not after. Record what the tool actually returned, including the parts it could not reach. When a step fails, say which step and why, then stop rather than guessing. A short true report beats a l…",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000003",
          "created_at": "2026-11-20T10:00:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000003"
          ]
        },
        "includes": {
          "users": [
            {
              "id": "2400000000000000001",
              "name": "Ada Example",
              "username": "ada_example"
            },
            {
              "id": "2400000000000000002",
              "name": "Ben Sample",
              "username": "ben_sample"
            }
          ]
        }
      }
    }
  },
  "conversation": {
    "status": 200,
    "body": {
      "meta": {
        "result_count": 0
      }
    }
  }
}
JSON
