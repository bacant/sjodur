import type { Rule } from "eslint";

/** ESLint rule: a Vue component starts with an HTML comment that says what it is for. */
export const vueHeaderComment: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { missing: "Start the component with a comment that says what it is for: <!-- … -->" },
  },
  create(context) {
    return {
      Program() {
        const header = /^\s*<!--([\s\S]*?)-->/.exec(context.sourceCode.text);
        if (!header?.[1].trim()) context.report({ loc: { line: 1, column: 0 }, messageId: "missing" });
      },
    };
  },
};
