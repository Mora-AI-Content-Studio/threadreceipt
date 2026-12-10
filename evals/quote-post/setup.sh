#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000005": {
      "status": 200,
      "body": {
        "data": {
          "id": "2060000000000000005",
          "text": "Adding context to this.",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000005",
          "created_at": "2026-11-20T10:00:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000005"
          ],
          "referenced_posts": [
            {
              "type": "quoted",
              "id": "2060000000000000050"
            }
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
          ],
          "posts": [
            {
              "id": "2060000000000000050",
              "text": "The quoted post, written by someone else.",
              "author_id": "2400000000000000002",
              "conversation_id": "2060000000000000050",
              "created_at": "2026-11-20T10:00:00.000Z",
              "edit_history_post_ids": [
                "2060000000000000050"
              ]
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
