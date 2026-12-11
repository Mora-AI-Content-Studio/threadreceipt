#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000015": {
      "status": 200,
      "body": {
        "data": {
          "id": "2060000000000000015",
          "text": "After the gap.",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000010",
          "created_at": "2026-11-20T10:04:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000015"
          ],
          "referenced_posts": [
            {
              "type": "replied_to",
              "id": "2060000000000000013"
            }
          ],
          "in_reply_to_user_id": "2400000000000000001"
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
    },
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
    "status": 200,
    "body": {
      "data": [
        {
          "id": "2060000000000000015",
          "text": "After the gap.",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000010",
          "created_at": "2026-11-20T10:04:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000015"
          ],
          "referenced_posts": [
            {
              "type": "replied_to",
              "id": "2060000000000000013"
            }
          ],
          "in_reply_to_user_id": "2400000000000000001"
        },
        {
          "id": "2060000000000000013",
          "text": "Note 4 of 4 on fixtures. 4/4",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000010",
          "created_at": "2026-11-20T10:03:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000013"
          ],
          "referenced_posts": [
            {
              "type": "replied_to",
              "id": "2060000000000000012"
            }
          ],
          "in_reply_to_user_id": "2400000000000000001"
        },
        {
          "id": "2060000000000000011",
          "text": "Note 2 of 4 on fixtures. 2/4",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000010",
          "created_at": "2026-11-20T10:01:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000011"
          ],
          "referenced_posts": [
            {
              "type": "replied_to",
              "id": "2060000000000000010"
            }
          ],
          "in_reply_to_user_id": "2400000000000000001"
        }
      ],
      "meta": {
        "result_count": 3
      }
    }
  }
}
JSON
