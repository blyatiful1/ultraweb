# registries

Ready-built React components from shadcn-format registries (the shadcn/ui registry, 21st.dev and others), and how to use one without importing somebody else's look.

Load when: a Next.js build (standard or flagship) needs a component the stack's primitives do not give, or the user asks for a component from a registry.
Reads: design/DIRECTION.md, design/SYSTEM.md, `components.json`. Writes: `components/`, a "Borrowed components" list in design/PROGRESS.md.

Not for one-page static builds: these components are React and Tailwind. A static page takes its effects from `<plugin>/kit` (`kit/README.md`) or from a design pack.

## Find

- The shadcn/ui registry first: `npx shadcn@<pin shadcn> search @shadcn -q "<need>"`, then `view`.
- A community registry when the official one has nothing. 21st.dev serves items at `https://21st.dev/r/<author>/<component>`. Any other registry is added under `registries` in `components.json` and used as `@name/item`.
- When the session has a registry's MCP server (shadcn's has `search_items_in_registries`, `view_items_in_registries` and `get_add_command_for_items`; 21st.dev has its own and needs the user's key), search with it.
- Never guess an item's address or paste a component from memory. If the search needs a key the session does not have, ask the user for the item's address or build the section from the stack's primitives.

## Vet, before adding

`npx shadcn@<pin shadcn> view <item>` prints the files and dependencies. Turn the item down when:

- it brings a second animation library (the stack has `motion`; an import from `framer-motion` is rewritten to `motion/react`, anything else is a reason to refuse);
- it needs Radix packages where the stack's Base UI primitive does the same job;
- its licence is missing or forbids the client's use. Licences belong to each author, not to the registry;
- it is the registry's most copied effect and the direction has no sentence that derives it from the subject (`references/taste.md`). A borrowed showpiece is the default look of everyone who borrowed it.

## Add, then make it the site's own

1. `npx shadcn@<pin shadcn> add "<address>"`. A registry that refuses or rate-limits is not retried in a loop: build the section yourself.
2. Replace every literal colour, font, radius and shadow with the site's tokens, and the demo copy and pictures with the site's.
3. Keep `"use client"` only on the part that needs it. Give the component a still state under `prefers-reduced-motion`, keyboard access and a visible focus ring.
4. At most two borrowed showpieces on a page, and never two of one kind.
5. Run the quick gates. A borrowed component is held to every check the rest of the site is.
6. Record it in design/PROGRESS.md and in the handoff: the address, the author, the licence, what you changed.
