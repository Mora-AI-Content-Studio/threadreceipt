# Rewrite thread assembly as one pass over the reply graph
Status: ready-for-agent
Type: task

Replace the walk-and-patch rules in `packages/core/src/ingest.ts` with one pass: build the author's reply graph once,
mark every unresolved edge (missing parent, cycle, missing reference, missing conversation_id), derive the chain from
the linked post's own self-reply chain and the reasons from the unresolved edges. Fresh Opus review of the design
before coding and of the diff after. Must turn the three STATUS findings (malformed-data false complete, off-chain
root, side-chain orphan) into fixtures that pass, and keep every existing fixture's status.
