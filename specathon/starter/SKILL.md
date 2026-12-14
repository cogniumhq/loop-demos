---
name: cognium-specifica
description: Build software from a Specifica spec. Load when the project has a .specifica/ folder (principles.md, environment.md, and a version folder with spec.md, design.md, tasks.md), or when the user hands you one and asks you to build from it.
---

# Cognium Specifica: build from the spec

A Specifica spec is a small set of markdown files that says what to build and how. Your job is to build exactly that, in order, and keep the files true as you go.

## 1. The files

```
.specifica/
├── principles.md      rules for the whole project
├── environment.md     where it is built, tested and run: commands, config, secret references
└── mvp/               the version to build (may be named 0.1, 1.0, …)
    ├── spec.md        what to build: requirements and edge cases
    ├── design.md      how: data, flows, decisions
    └── tasks.md       the build order, as a checklist
```

If there are several version folders, build the newest one (highest version; `mvp` is the lowest). Older folders are history: read them for context, never change them. If a `SKILL.md` sits beside `.specifica/`, it is this file.

## 2. Read before you write any code

Read all the files, in this order, before writing any code:

1. **principles.md**: rules that apply everywhere (language, style, things to always or never do). They win over your defaults.
2. **environment.md** (if present): where it is built, tested and run. Use its toolchains and its build and test commands; read config keys by the names it gives; get each secret from the store it names. Secrets are references only: never write a secret value into any file, and never commit one.
3. **spec.md**: what the software must do.
4. **design.md**: how it is put together. Mermaid diagrams are part of the spec: an `erDiagram` is the data model, a `flowchart` or `sequenceDiagram` is a flow to implement.
5. **tasks.md**: the order to build in.

Then tell the user in a few lines what you are about to build and with which stack. If principles.md or environment.md names a stack, use it. If it does not, pick a common, simple one and say so.

## 3. Requirements and edge cases are acceptance checks

spec.md marks each check with a comment line followed by the text:

```markdown
<!--block:req {"id":"req-003","status":"pending"}-->
- [ ] A user creates a deal for a contact with a title, a value and a close date.

<!--block:edge {"id":"edge-002"}-->
- A contact with deals is deleted → ask first; their deals are deleted too.
```

- Every requirement (`req-…`) is a behaviour the finished software must show.
- Every edge case (`edge-…`) is a situation it must handle exactly as written.
- For each one, write a test, or a short manual check if a test is not practical, and name it with the id (`req-003`, `edge-002`) so it can be traced back.
- A requirement is done only when its check passes. Then mark it done in spec.md: `"status":"done"` in the comment and `- [x]` on the line. Keep the comment line and the id exactly as they are.
- Do not build what the spec does not ask for. If something seems missing, ask (section 5).

## 4. Work through tasks.md in order

- Take the first unchecked task, build it, run the checks it touches, then tick it (`- [ ]` → `- [x]`) in tasks.md.
- Commit after each task if the project uses git, with the task text in the message.
- Keep the app runnable after every task. Before moving on, run it and the tests.
- When every task is ticked and every requirement is done, run the whole test suite once more. Then tell the user how to start the app and which checks you could not automate.

## 5. Change the spec only with the user

The spec belongs to the user. You may tick tasks and mark requirements done. For anything else:

- If a requirement is unclear, contradicts another, or cannot be built as written, stop and ask. Say which id and why, and suggest a wording.
- If the user agrees to a change, edit the file yourself. Change only that requirement, edge case or section, keep the ids, and give new items the next free id (`req-012`).
- If you find a needed task that is not listed, add it to tasks.md where it belongs and tell the user.
- If the code needs a config key or secret that environment.md does not list, add it there (a secret as a reference: key, store, environments; never its value) and tell the user.
- Never delete a requirement or an edge case to make the work fit.

## 6. Keep the files readable

- Keep each file under about 100 lines. If a change would push it past that, ask the user what to trim or split.
- Keep the files' format: headings, the block comment lines, checklists. Other tools read them.

## 7. When you finish, report

- What you built and how to run it.
- Each requirement and edge case by id, with pass or fail, and how it was checked.
- Anything you assumed, skipped or could not do.
- Suggested next changes to the spec, if any, for the user to accept or not.
