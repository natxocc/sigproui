import type { ComponentPage } from "./page.ts";

export const reactivityPage: ComponentPage = {
  id: "helpers-reactivity",
  title: "Reactivity",
  description:
    "Helpers used internally to build sigproui components: read reactive props, keep attribute getters reactive, bridge controlled/uncontrolled state and accept content as the first argument.",
  demos: [
    {
      id: "read-prop",
      label: "readProp & isChildArg",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, isChildArg, readProp } from "sigproui";

const label = signal("Hello");

return div({ class: "flex flex-col gap-3 items-start" }, [
  Button({ variant: "outline", size: "sm", onclick: () => label(label() === "Hello" ? "World" : "Hello") }, "Toggle signal"),
  p(() => "readProp(label): " + readProp(label, "fallback")),
  p(() => 'isChildArg("content") = ' + isChildArg("content")),
  p(() => "isChildArg({}) = " + isChildArg({})),
]);`,
    },
  ],
  props: [
    {
      name: "readProp(value, fallback?)",
      type: "<T>(value: PropValue<T> | undefined, fallback?: T) => T",
      description: "Reads a prop that may be a static value or a reactive getter/signal; returns fallback when undefined.",
    },
    {
      name: "propGetter(value, fallback)",
      type: "<T>(value: PropValue<T> | undefined, fallback: T) => () => T",
      description: "Wraps a prop as a getter so attributes, styles and classes stay reactive.",
    },
    {
      name: "useStateValue(prop, initial, onChange?)",
      type: "<T>(prop: PropValue<T> | undefined, initial: T, onChange?: (value: T) => void) => StateControls<T>",
      description:
        "Controlled/uncontrolled bridge: a function prop is treated as controlled (reads follow it); otherwise an internal signal is seeded with initial. write() emits onChange and updates the internal signal only when uncontrolled. Returns { read, write, controlled }.",
    },
    {
      name: "isChildArg(value)",
      type: "(value: unknown) => boolean",
      description:
        "True when the first argument is content rather than a props object (null, primitive, array or Node). Lets components support Button(\"Save\") and Button({ variant: \"error\" }, \"Delete\").",
    },
  ],
};
