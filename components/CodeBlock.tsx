"use client";

import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { common, createLowlight } from "lowlight";

const lowlight = createLowlight(common);

const LANGUAGE_LABELS: Record<string, string> = {
  cpp: "C++",
  csharp: "C#",
  css: "CSS",
  go: "Go",
  graphql: "GraphQL",
  html: "HTML",
  java: "Java",
  javascript: "JavaScript",
  json: "JSON",
  kotlin: "Kotlin",
  markdown: "Markdown",
  objectivec: "Objective-C",
  php: "PHP",
  "php-template": "PHP template",
  plaintext: "Plain text",
  python: "Python",
  "python-repl": "Python REPL",
  ruby: "Ruby",
  rust: "Rust",
  scss: "SCSS",
  shell: "Shell",
  sql: "SQL",
  swift: "Swift",
  typescript: "TypeScript",
  vbnet: "VB.NET",
  wasm: "WebAssembly",
  xml: "HTML/XML",
  yaml: "YAML",
};

function languageLabel(language: string) {
  return (
    LANGUAGE_LABELS[language] ??
    language
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

function CodeBlockView({
  node,
  updateAttributes,
  extension,
}: NodeViewProps) {
  const language = (node.attrs.language as string | null) ?? "plaintext";
  const options = extension.options as {
    lowlight?: { listLanguages: () => string[] };
  };
  const languages = (options.lowlight?.listLanguages() ?? []).sort();

  return (
    <NodeViewWrapper className="code-block">
      <div className="code-block-toolbar" contentEditable={false}>
        <select
          aria-label="Code language"
          className="code-block-language"
          value={language}
          onChange={(event) =>
            updateAttributes({ language: event.target.value })
          }
          contentEditable={false}
        >
          {languages.map((value) => (
            <option key={value} value={value}>
              {languageLabel(value)}
            </option>
          ))}
        </select>
      </div>
      <pre>
        <NodeViewContent as="code" />
      </pre>
    </NodeViewWrapper>
  );
}

export const CodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      "Mod-a": ({ editor }) => {
        const { selection } = editor.state;
        const { $from } = selection;

        if ($from.parent.type.name !== "codeBlock") {
          return false;
        }

        const from = $from.start($from.depth);
        const to = $from.end($from.depth);

        return editor
          .chain()
          .setTextSelection({ from, to })
          .scrollIntoView()
          .run();
      },
    };
  },
}).configure({
  lowlight,
  defaultLanguage: "plaintext",
});

export default CodeBlockView;
