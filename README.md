# Sift, built in my own repository

A starting repository for the Sift build of thinkLikeAI: an email triage agent, built with your own tools and your
coding agent. `SPEC.md` says what to build; `AGENTS.md` is for your coding agent.

## Start

1. Create your repository from this template, then clone it.
2. Build Sift. Write in `thinklikeai.json` the command that runs it on one thread (`cmd`), and the command that
   installs it if it needs one (`install`).
3. Try it on your machine: `npx thinklikeai-check sift`. That score is declared.
4. Link this repository to your thinkLikeAI account: `npx thinklikeai-check link`, then type the code on the site.
5. Commit `thinklikeai.json` and push. At each push, GitHub Actions runs your build on the threads of the check,
   thinkLikeAI's workflow scores the answers on a separate runner, and the score arrives on your board, verified by
   test.

`link` prints the line of your badge. Paste it here.

## What the workflow passes to your build

Only the secrets `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` and `GEMINI_API_KEY`, when this repository has them, and only
to the step that runs the build. See `.github/workflows/thinklikeai-check.yml`.
