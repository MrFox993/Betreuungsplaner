# Project Workflow

## Before changing code
- Inspect the repository structure, current branch, working tree, package scripts, and relevant implementation before proposing or editing files.
- Treat the checked-out source code as authoritative. Do not assume a framework or architecture from an earlier plan or README alone.
- Summarize the intended change and likely affected files before broad or multi-file work.
- Prefer the smallest coherent change. Avoid unrelated refactors, formatting churn, and new dependencies.

## Implementation
- Preserve existing behavior unless the task explicitly changes it.
- Follow established naming, file organization, and coding conventions.
- Keep responsibilities focused and avoid unnecessary abstraction.
- Handle loading, empty, error, and boundary states where relevant.
- Never put secrets, credentials, private URLs, or personal data into source control.
- Do not overwrite user changes or discard uncommitted work.

## Completion
- Review the diff for accidental changes and regressions.
- Run the most relevant available checks.
- Report changed files, commands executed, test results, and any remaining limitations accurately.
- Do not commit, push, merge, or deploy unless explicitly requested.
