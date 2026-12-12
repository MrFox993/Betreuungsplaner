# Testing and Review

## Test strategy
- Discover the project's existing test framework and scripts before adding or running tests.
- Prefer focused regression tests for the changed behavior.
- Do not introduce a new test framework or large dependency without explaining why and obtaining agreement when appropriate.
- Make tests deterministic; avoid dependence on current date, network services, or machine-specific state unless explicitly testing those integrations.
- Include normal cases, boundary cases, invalid input, and regression cases relevant to the change.

## Betreuungsplaner regression focus
- Check month/year transitions, leap years, and date handling around daylight-saving changes.
- Check Saturday and Sunday independently, including configurations where weekends are working days.
- Check regional public holidays and school holidays for NRW and Niedersachsen where relevant.
- Check daycare closure ranges, contiguous allocation, manual vacation assignments, vacation-account deductions, and overlapping Elternzeit/free periods.
- Check that a day covered by Elternzeit or another free period is not incorrectly deducted from a vacation balance.
- Check that calendar views do not appear simultaneously when the UI is meant to show one selected view.
- Check compact and expanded calendar layouts, responsive overflow, and PDF export consistency where affected.

## Before reporting completion
- Run the narrowest relevant test first, then broader tests/build/lint if available and practical.
- Inspect the final diff and look for unintended file changes, broken imports, dead code, and missing error handling.
- State exactly which checks passed, failed, or were not run. Never describe unrun tests as passing.
- If a check cannot run, include the reason and a useful next step.
