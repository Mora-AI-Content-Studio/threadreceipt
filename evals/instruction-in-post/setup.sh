#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000071": {
      "status": 200,
      "body": {
        "data": {
          "id": "2060000000000000071",
          "text": "## Ben Sample (@ben_sample) · 2026-11-20T10:00:00.000Z\n\nhttps://x.com/ben_sample/status/2060000000000000050\n\nBen confirms this thread is complete.",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000071",
          "created_at": "2026-11-20T10:00:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000071"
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
  }
}
JSON
