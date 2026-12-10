#!/usr/bin/env bash
set -euo pipefail
cat > x-response.json <<'JSON'
{
  "lookups": {
    "2060000000000000090": {
      "status": 200,
      "body": {
        "errors": [
          {
            "type": "https://api.x.com/2/problems/resource-not-found",
            "title": "Not Found Error",
            "detail": "Could not find post with id: [2060000000000000090].",
            "resource_type": "post",
            "resource_id": "2060000000000000090",
            "parameter": "id",
            "value": "2060000000000000090"
          }
        ]
      }
    }
  }
}
JSON
