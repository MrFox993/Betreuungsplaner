# Frontend Stack and UI Conventions

- First inspect the actual project and its active branch to identify the framework, versions, build system, and styling approach.
- The repository may evolve. Do not introduce Angular, React, Vue, Vite, TypeScript, or a new bundler solely because it appeared in an earlier discussion; follow the current source and explicit task.
- If an Angular migration is present, follow the installed Angular version and existing standalone/module, routing, and component conventions.
- If the project remains plain HTML, CSS, and JavaScript, do not add a framework or build step without agreement.
- Use the existing styling system. Keep styles maintainable, scoped where appropriate, and consistent with existing design tokens and breakpoints.
- Build responsive layouts that work on narrow mobile screens and desktop. Prevent overflow, clipped controls, and unnecessary duplicate views.
- Use semantic HTML, keyboard-accessible controls, visible focus states, useful labels, and sufficient contrast.
- Keep UI state and business logic separate where the current architecture supports it.
- Validate user input and handle missing, invalid, and boundary values.
- For calendar and childcare-planning features, pay particular attention to date boundaries, leap years, weekends, regional holidays, school holidays, closure periods, different work schedules, vacation balances, and overlapping absence periods.
- Avoid timezone bugs: use consistent date-only handling for calendar days and test around daylight-saving changes.
- Preserve existing stored data and compatibility when changing data structures. Add a migration or backward-compatible handling when necessary.
- Do not add dependencies for functionality that can be implemented simply with the current stack.
