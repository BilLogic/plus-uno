/**
 * What the lookup's orientation, instructions and tool descriptions are on the real index.
 * `ds-lookup.test.mjs` asserts the lookup still sends exactly this. A `.mjs` and not JSON,
 * so the scan of an eval copy's documents does not read the full text as a pointer.
 */
export default {
  "orientation": "PLUS design system: the React components, containers, patterns and tokens every PLUS prototype is built from. A name the lookup does not know does not exist here: propose it rather than write it.\n\nBarrel (import PLUS components only from here):\n- @/components: all components and containers (Frame, which every full page starts from, Page, Section, Card, Table, overlays, Button, TextField, SectionMessage...)\n\nBuild in five stages:\n1. Container — which container each screen sits in and what fills its slots: ds_find (a brief or component list returns the kit, and the nearest phase Flow as a worked example when one fits: ds_guide(\"flow <name>\"), with Screen details at ds_guide(\"screen <area>[/<tab>]/<page>\")), ds_guide(\"containers\")\n2. Blocks — the Sections and Cards on the grid, and which pattern governs each situation: ds_guide(\"patterns\"), then ds_guide(\"<pattern>\")\n3. Pieces — the components in each slot and their props: ds_find → ds_get\n4. Polish — spacing, type, color, radius and elevation tokens by role: ds_tokens(\"<role>\")\n5. Motion — which state changes animate and with which transition: ds_guide(\"motion\")\n\nHard rules:\n- Container, then blocks, then pieces.\n- Use the PLUS component if one exists; for interactive behavior no PLUS component has, use ui-sdk directly, styled as PLUS with --ds-* tokens, by ds_guide(\"ui-sdk\").\n- Props and values come from ds_get, never from memory.\n- Style with semantic or component tokens (ds_tokens); never a literal, never a primitive (--palette-*, --space-<n>).\n- Icons are Font Awesome Free: fa-solid, fa-regular, fa-brands.\n- A full page starts from a container: Frame with the PLUS Sidebar, sidebar={<Sidebar user activeId />}, even when the brief names no navigation (ds_guide(\"frame\")).\n- Run ds_check once at the end.",
  "instructions": "PLUS design system: the React components, containers, patterns and tokens every PLUS prototype is built from. A name the lookup does not know does not exist here: propose it rather than write it.\n\nBarrel (import PLUS components only from here):\n- @/components: all components and containers (Frame, which every full page starts from, Page, Section, Card, Table, overlays, Button, TextField, SectionMessage...)\n\nBuild in five stages:\n1. Container — which container each screen sits in and what fills its slots: ds_find (a brief or component list returns the kit, and the nearest phase Flow as a worked example when one fits: ds_guide(\"flow <name>\"), with Screen details at ds_guide(\"screen <area>[/<tab>]/<page>\")), ds_guide(\"containers\")\n2. Blocks — the Sections and Cards on the grid, and which pattern governs each situation: ds_guide(\"patterns\"), then ds_guide(\"<pattern>\")\n3. Pieces — the components in each slot and their props: ds_find → ds_get\n4. Polish — spacing, type, color, radius and elevation tokens by role: ds_tokens(\"<role>\")\n5. Motion — which state changes animate and with which transition: ds_guide(\"motion\")\n\nHard rules:\n- Container, then blocks, then pieces.\n- Use the PLUS component if one exists; for interactive behavior no PLUS component has, use ui-sdk directly, styled as PLUS with --ds-* tokens, by ds_guide(\"ui-sdk\").\n- Props and values come from ds_get, never from memory.\n- Style with semantic or component tokens (ds_tokens); never a literal, never a primitive (--palette-*, --space-<n>).\n- Icons are Font Awesome Free: fa-solid, fa-regular, fa-brands.\n- A full page starts from a container: Frame with the PLUS Sidebar, sidebar={<Sidebar user activeId />}, even when the brief names no navigation (ds_guide(\"frame\")).\n- Run ds_check once at the end.\n\nEvery PLUS UI task starts with ds_find and finishes with ds_check at zero failing findings. A miss names the tool to call instead.",
  "tools": [
    {
      "name": "ds_find",
      "description": "A screen starts from a container. A brief or three or more component names returns a kit: container, patterns, components and token roles. Step 1 of 5, the entry point: what PLUS has for a task, a name or an alias. Returns short ranked matches across patterns, components, tokens and Font Awesome Free icons; Figma component names resolve to their code name; a not-here name (Alert, Card, a Pro icon) comes back with its replacement. Ranks on name, aliases, summary and the Usage text; a token or icon query says so in its words. Next: ds_get for the names you will use.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "query": {
            "type": "string",
            "description": "A task in words (\"a table of students\"), a name (\"Card\"), a Figma name or an icon."
          }
        },
        "required": [
          "query"
        ]
      }
    },
    {
      "name": "ds_get",
      "description": "Step 2 of 5: full records for names ds_find returned: import line, props with allowed values, usage, best practices with their rule ids, accessibility notes and the Figma mapping. Pass section to load one part. A retired or not-here name returns its replacement; a misspelled name, prop or value returns the nearest one. Next: ds_tokens for styling.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "names": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Component, pattern, prop (Button.appearance) or token names."
          },
          "section": {
            "type": "string",
            "enum": [
              "props",
              "usage",
              "practices",
              "a11y",
              "behavior",
              "figma",
              "examples"
            ],
            "description": "One part only; leave out for all. practices is Best practices; behavior is the ui-sdk parts underneath with their keys, states and events, and the agent layer; examples is its old name."
          }
        },
        "required": [
          "names"
        ]
      }
    },
    {
      "name": "ds_tokens",
      "description": "Step 3 of 5: the token steps for a styling role (stack, inline, pad, card, ds-text…), each with its intent, so you pick by role rather than by value. Primitives are left out: consumer code reads these steps. Next: ds_guide for layout and content, then write.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "role": {
            "type": "string",
            "description": "A role (\"stack\", \"card\", \"ds-background\") or an exact token name (\"--stack-md\")."
          }
        },
        "required": [
          "role"
        ]
      }
    },
    {
      "name": "ds_guide",
      "description": "A screen starts from a container. Step 4 of 5: a guideline (layout formulas, grid, content, accessibility, color…) or why a ds_check rule fired, with what to write instead. Pattern and container guides return the brief chooser and section list by default; pass full: true for the whole page. \"flow <name>\" returns a phase Flow worked example; \"screen <area>[/<tab>]/<page>\" returns one Screen with its states, parts and flows-through; \"flows\" and \"screens\" list both shelves. \"ui-sdk\" returns how to build behavior no PLUS component has: PLUS's rules, then the installed ui-sdk skill, whose files open by name (\"ui-sdk testing\"). With no argument, the orientation: what the system is, the barrels, the tool order and the hard rules. Next: write the code, then ds_check.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "topic": {
            "type": "string",
            "description": "A guideline topic (\"layout\", \"filter\", \"toolbar\"), a rule id (\"ds/no-raw-literal\") or a flow (\"flow call-off-a-session\") or screen (\"screen toolkit/sessions/overview\"); leave out for the orientation."
          },
          "section": {
            "type": "string",
            "description": "One section of the page (\"Best practices\", \"Slots\"), or \"full\" for the whole page."
          },
          "full": {
            "type": "boolean",
            "description": "Return the full page instead of the brief chooser and section list."
          }
        }
      }
    },
    {
      "name": "ds_check",
      "description": "Step 5 of 5, the finish: runs check:ds-usage on code or paths and returns each escape with its rule id, line and fix. Done is zero failing findings. ds_guide(rule id) explains a rule.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "code": {
            "type": "string",
            "description": "Source to check."
          },
          "path": {
            "type": "string",
            "description": "The file name the code would have, for its language and page rules (default prototypes/snippet.jsx)."
          },
          "paths": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Repo-relative files or folders to check instead of code."
          }
        }
      }
    }
  ]
};
