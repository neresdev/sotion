"use client";

import { Extension, type Editor, type Range } from "@tiptap/core";
import Suggestion from "@tiptap/suggestion";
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
            onStart: (props: any) => {
              component = new ReactRenderer(SlashCommandList, {
                props,
                editor: props.editor,
              });

              if (!props.clientRect) return;

              popup = tippy("body", {
                getReferenceClientRect: props.clientRect as any,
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
            onUpdate: (props: any) => {
              component?.updateProps(props);

              if (!props.clientRect) return;

              popup[0]?.setProps({
                getReferenceClientRect: props.clientRect as any,
              });
            },
            onKeyDown: (props: any) => {
              if (props.event.key === "Escape") {
                popup[0]?.hide();
                return true;
              }

              const list = component?.ref as
                | { onKeyDown?: (value: any) => boolean }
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
    return [
      Suggestion({
        editor: this.editor,
        ...(this.options.suggestion as any),
      }),
    ];
  },
});
