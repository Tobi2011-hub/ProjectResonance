import globals from "globals";
import pluginJs from "@eslint/js";
import pluginReact from "eslint-plugin-react";
import pluginReactHooks from "eslint-plugin-react-hooks";
import pluginUnusedImports from "eslint-plugin-unused-imports";

/** Custom rule: disallow // comments in JSX text nodes (they render as visible text) */
const noJsxCommentLeak = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow // comments in JSX text nodes",
      recommended: true,
    },
    fixable: "code",
    schema: [],
    messages: {
      jsxCommentLeak: "// comments in JSX render as visible text. Use {/* ... */} instead.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    return {
      JSXText(node) {
        const text = node.value;
        const lines = text.split("\n");
        lines.forEach((line, i) => {
          const trimmed = line.trimStart();
          if (trimmed.startsWith("//")) {
            const loc = sourceCode.getLocFromIndex(node.range[0] + line.indexOf("//"));
            context.report({
              node,
              loc,
              messageId: "jsxCommentLeak",
              fix(fixer) {
                const start = node.range[0] + line.indexOf("//");
                const end = node.range[0] + line.length;
                return fixer.replaceTextRange([start, end], `{/* ${trimmed.slice(2).trim()} */}`);
              },
            });
          }
        });
      },
    };
  },
};

/** Custom rule: disallow documentation-style JSX comments that leak as HTML comments */
const noJsxDocCommentLeak = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow documentation-style JSX comments that render as HTML comments",
      recommended: true,
    },
    fixable: "code",
    schema: [],
    messages: {
      jsxDocCommentLeak: "Documentation-style JSX comments ({{text}}) render as HTML comments. Remove or move outside JSX.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    const docPatterns = [
      /Game phase:/i,
      /^setup$/i,
      /^options$/i,
      /^result$/i,
      /^gameover$/i,
      /^run$/i,
      /displays? /i,
      /shows? /i,
      /includes? /i,
    ];
    
    return {
      JSXOpeningElement(node) {
        // Check comments before this element
        const comments = sourceCode.getCommentsBefore(node);
        comments.forEach((comment) => {
          if (comment.type === "Block" && comment.value.startsWith("*")) {
            const text = comment.value.trim();
            const isDocComment = docPatterns.some((pattern) => pattern.test(text));
            if (isDocComment) {
              context.report({
                node: comment,
                messageId: "jsxDocCommentLeak",
                data: { text: text.substring(0, 50) },
                fix(fixer) {
                  return fixer.remove(comment);
                },
              });
            }
          }
        });
      },
    };
  },
};

export default [
  {
    files: [
      "src/components/**/*.{js,mjs,cjs,jsx}",
      "src/pages/**/*.{js,mjs,cjs,jsx}",
      "src/Layout.jsx",
    ],
    ignores: ["src/lib/**/*", "src/components/ui/**/*"],
    ...pluginJs.configs.recommended,
    ...pluginReact.configs.flat.recommended,
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    settings: {
      react: {
        version: "detect",
      },
    },
    plugins: {
      react: pluginReact,
      "react-hooks": pluginReactHooks,
      "unused-imports": pluginUnusedImports,
      "custom-rules": { rules: { "no-jsx-comment-leak": noJsxCommentLeak, "no-jsx-doc-comment-leak": noJsxDocCommentLeak } },
    },
    rules: {
      "no-unused-vars": "off",
      "react/jsx-uses-vars": "error",
      "react/jsx-uses-react": "error",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react/no-unknown-property": [
        "error",
        { ignore: ["cmdk-input-wrapper", "toast-close"] },
      ],
      "react-hooks/rules-of-hooks": "error",
      "custom-rules/no-jsx-comment-leak": "error",
      "custom-rules/no-jsx-doc-comment-leak": "error",
    },
  },
];
