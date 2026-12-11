import SEC001 from "./security/SEC001-hidden-unicode.mjs";
import SEC002 from "./security/SEC002-hardcoded-secrets.mjs";
import SEC003 from "./security/SEC003-unsafe-shell-pipe.mjs";
import SEC004 from "./security/SEC004-dangerous-permissions.mjs";
import SEC005 from "./security/SEC005-unpinned-mcp-npx.mjs";
import SEC006 from "./security/SEC006-literal-env-header.mjs";
import SEC007 from "./security/SEC007-exfil-webhook-urls.mjs";
import SEC008 from "./security/SEC008-mcp-https-only.mjs";
import SEC009 from "./security/SEC009-prompt-injection-override.mjs";

import SCH001 from "./schema/SCH001-skill-frontmatter.mjs";
import SCH002 from "./schema/SCH002-unknown-frontmatter.mjs";
import SCH003 from "./schema/SCH003-mcp-json-schema.mjs";
import SCH004 from "./schema/SCH004-cursor-mdc-frontmatter.mjs";
import SCH005 from "./schema/SCH005-duplicate-skill-name.mjs";

import DRF001 from "./drift/DRF001-broken-file-refs.mjs";
import DRF002 from "./drift/DRF002-package-manager-drift.mjs";
import DRF003 from "./drift/DRF003-missing-npm-script.mjs";
import DRF004 from "./drift/DRF004-conflicting-directives.mjs";
import DRF006 from "./drift/DRF006-broken-markdown-links.mjs";

import BUD001 from "./budget/BUD001-context-char-limit.mjs";
import BUD002 from "./budget/BUD002-memory-line-limit.mjs";
import BUD003 from "./budget/BUD003-token-budget-bloat.mjs";
import BUD004 from "./budget/BUD004-weak-skill-description.mjs";
import BUD005 from "./budget/BUD005-duplicate-instructions.mjs";
import BUD006 from "./budget/BUD006-oversized-code-block.mjs";

export const RULES = [
  SEC001, SEC002, SEC003, SEC004, SEC005, SEC006, SEC007, SEC008, SEC009,
  SCH001, SCH002, SCH003, SCH004, SCH005,
  DRF001, DRF002, DRF003, DRF004, DRF006,
  BUD001, BUD002, BUD003, BUD004, BUD005, BUD006,
];

export const RULES_BY_ID = new Map(RULES.map((r) => [r.id, r]));
