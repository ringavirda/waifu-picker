# @waifu-picker/zzz

The agent data join and the filter rules, pure functions with tests. `toAgents`
joins the Enka avatar and name files into agents; `parseAgentFilters` and
`filterAgents` turn URL search params into a filtered list; `nextBirthday`
finds the agent whose birthday is today or comes next.

    src/agents      the join and the filters
    src/birthdays   the birthday lookup
    data            the birthday tables
    scripts         the birthdays generator
    test            mirrors src

    pnpm --filter @waifu-picker/zzz build
    pnpm --filter @waifu-picker/zzz test

## Birthdays

Enka has no birthdays, so they come from two files, agent id to `MM-DD`:

- `data/birthdays.json` is generated from the
  [ZenlessData](https://github.com/malu-no996/ZenlessData) datamine by
  `pnpm --filter @waifu-picker/zzz birthdays` (`scripts/birthdays.ts`, run by Node 24
  directly). Run it by hand after a game
  update; the build never fetches it.
- `data/birthdays.manual.json` is kept by hand for agents the datamine lacks.
  Its dates win over the generated ones.
