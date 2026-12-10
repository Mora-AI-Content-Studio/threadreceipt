#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000051": {
      "status": 200,
      "body": {
        "data": {
          "id": "2060000000000000051",
          "text": "https://t.co/art4",
          "author_id": "2400000000000000001",
          "conversation_id": "2060000000000000051",
          "created_at": "2026-11-20T10:00:00.000Z",
          "edit_history_post_ids": [
            "2060000000000000051"
          ],
          "article_title": {
            "title": "Prompts I use"
          },
          "article": {
            "title": "Prompts I use",
            "preview_text": "Here is the prompt you can copy.",
            "plain_text": "Here is the prompt you can copy:\n\nRun it once a day.",
            "cover_media": "3_100",
            "media_entities": [
              "3_101",
              "7_102"
            ],
            "entities": {
              "code": [
                {
                  "code": "",
                  "content": "Review the diff and list risks.",
                  "language": "text"
                },
                {
                  "code": "",
                  "content": "",
                  "language": "bash"
                }
              ]
            }
          }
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
