"use client";

import { Extension, type Editor, type Range } from "@tiptap/core";
import Suggestion, {
  type SuggestionKeyDownProps,
  type SuggestionOptions,
  type SuggestionProps,
} from "@tiptap/suggestion";
import { ReactRenderer } from "@tiptap/react";
import tippy, { type Instance } from "tippy.js";
import SlashCommandList, { type CommandItem } from "./SlashCommandList";
import { COMMANDS } from "./slash-commands";

export const SlashCommand = Extension.create({
  name: "slashCommand",

  addOptions() {
    return {
      suggestion: {
        char: "/",
        startOfLine: false,
        allowSpaces: false,
        items: ({ query }: { query: string }) =>
          COMMANDS.filter((item) => {
            const haystack = [
              item.title,
              item.description,
              ...(item.keywords ?? []),
            ]
              .join(" ")
              .toLowerCase();
            return haystack.includes(query.toLowerCase());
          }).slice(0, 10),
        command: ({
          editor,
          range,
          props,
        }: {
          editor: Editor;
          range: Range;
          props: CommandItem;
        }) => {
          props.command({ editor, range });
        },
        render: () => {
          let component: ReactRenderer | null = null;
          let popup: Instance[] = [];

          return {
            onStart: (props: SuggestionProps<CommandItem, CommandItem>) => {
              component = new ReactRenderer(SlashCommandList, {
                props,
                editor: props.editor,
              });

              if (!props.clientRect) return;

              popup = tippy("body", {
                getReferenceClientRect:
                  props.clientRect as () => DOMRect,
                appendTo: () => document.body,
                content: component.element,
                showOnCreate: true,
                interactive: true,
                trigger: "manual",
                placement: "bottom-start",
                theme: "sotion",
                arrow: false,
                offset: [0, 8],
              });
            },
            onUpdate: (props: SuggestionProps<CommandItem, CommandItem>) => {
              component?.updateProps(props);

              if (!props.clientRect) return;

              popup[0]?.setProps({
                getReferenceClientRect:
                  props.clientRect as () => DOMRect,
              });
            },
            onKeyDown: (props: SuggestionKeyDownProps) => {
              if (props.event.key === "Escape") {
                popup[0]?.hide();
                return true;
              }

              const list = component?.ref as
                | {
                    onKeyDown?: (value: SuggestionKeyDownProps) => boolean;
                  }
                | null
                | undefined;

              return list?.onKeyDown?.(props) ?? false;
            },
            onExit: () => {
              popup[0]?.destroy();
              component?.destroy();
            },
          };
        },
      },
    };
  },

  addProseMirrorPlugins() {
    const suggestion = this.options.suggestion as Omit<
      SuggestionOptions<CommandItem, CommandItem>,
      "editor"
    >;

    return [
      Suggestion({
        ...suggestion,
        editor: this.editor,
      }),
    ];
  },
});
