#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000010": {
      "status": 200,
      "body": {
        "data": {
          "id": "2060000000000000010",
          "text": "Thread start: four short notes on fixtures. 1/4",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000010",
          "created_at": "2026-11-20T10:00:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000010"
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
    "status": 403,
    "body": {
      "title": "Forbidden",
      "type": "about:blank",
      "status": 403,
      "detail": "Forbidden"
    }
  }
}
JSON
