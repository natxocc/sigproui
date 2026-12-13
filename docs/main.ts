import { effect, exposeTags, h, mount, signal } from "sigpro";
import type { Child } from "sigpro";
import { pages } from "./components/index.ts";
import { renderComponentPage } from "./page.ts";
import type { DateRange } from "../src/index.ts";
import type { MenuEntry } from "../src/index.ts";
import {
  Accordion,
  Alert,
  AlertDialog,
  AspectRatio,
  Avatar,
  AvatarGroup,
  AvatarGroupCount,
  Badge,
  Breadcrumb,
  Bubble,
  BubbleContent,
  BubbleReactions,
  Button,
  Calendar,
  Card,
  Carousel,
  Chart,
  Checkbox,
  Collapsible,
  Combobox,
  Command,
  CommandDialog,
  ContextMenu,
  DataTable,
  DatePicker,
  DatePickerRange,
  Dialog,
  Drawer,
  DropdownMenu,
  Field,
  FieldGroup,
  FieldLegend,
  FieldSet,
  FileUpload,
  Form,
  HoverCard,
  Input,
  InputOTP,
  Kbd,
  Label,
  Marker,
  MarkerContent,
  MarkerIcon,
  Menubar,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
  NavBar,
  NavigationMenu,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  Resizable,
  Select,
  Separator,
  Sheet,
  Sidebar,
  Skeleton,
  Slider,
  Spinner,
  Switch,
  Table,
  Tabs,
  Textarea,
  Toaster,
  Toggle,
  ToggleGroup,
  Tooltip,
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
  toast,
} from "../src/index.ts";

exposeTags();

const {
  div,
  span,
  p,
  header,
  aside,
  main,
  section,
  h1,
  h2,
  ul,
  li,
  a,
} = window;

/* ---------------------------------------------------------------- theme -- */

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const theme = signal<string>(
  localStorage.getItem("docs-theme") ?? (prefersDark ? "dark" : "light"),
);

effect(() => {
  document.documentElement.classList.toggle("dark", theme() === "dark");
  localStorage.setItem("docs-theme", theme());
});

/* -------------------------------------------------------------- helpers -- */

const codeBlock = (src: string): Element =>
  h("pre", { class: "demo-code" }, h("code", {}, src.trim()));

interface Demo {
  id: string;
  title: string;
  description: string;
  code: string;
  example: Child | Child[];
}

const demos: Demo[] = [];

/* ---------------------------------------------------------- examples ----- */

const buttonVariants = [
  { id: "default", label: "Default" },
  { id: "secondary", label: "Secondary" },
  { id: "destructive", label: "Destructive" },
  { id: "outline", label: "Outline" },
  { id: "ghost", label: "Ghost" },
  { id: "link", label: "Link" },
] as const;

demos.push({
  id: "button",
  title: "Button",
  description: "Seis variantes y cinco tamaños. Auto-estilizado: el consumidor no escribe clases.",
  code: `Button({ variant: "default" }, "Default")
Button({ variant: "destructive", size: "sm" }, "Delete")
Button({ variant: "outline", size: "xs" }, "Extra small")
Button({ variant: "outline", size: "icon", "aria-label": "X" }, icon)`,
  example: [
    div({ class: "demo-row" }, buttonVariants.map((v) => Button({ variant: v.id }, v.label))),
    div({ class: "demo-row" }, [
      Button({ size: "xs" }, "Extra small"),
      Button({ size: "sm" }, "Small"),
      Button({}, "Default"),
      Button({ size: "lg" }, "Large"),
      Button({ size: "icon", "aria-label": "Favorito" }, "★"),
      Button({ disabled: true }, "Disabled"),
    ]),
  ],
});

demos.push({
  id: "badge",
  title: "Badge",
  description: "Etiquetas de estado.",
  code: `Badge({ variant: "default" }, "Nuevo")
Badge({ variant: "secondary" }, "Beta")
Badge({ variant: "destructive" }, "Error")
Badge({ variant: "outline" }, "Outline")`,
  example: div(
    { class: "demo-row" },
    (["default", "secondary", "destructive", "outline"] as const).map((v) =>
      Badge({ variant: v }, v),
    ),
  ),
});

demos.push({
  id: "input",
  title: "Input",
  description: "Campo de texto con foco, hover y estado inválido.",
  code: `Input({ type: "email", placeholder: "tu@email.com" })
Input({ invalid: true, placeholder: "Campo inválido" })`,
  example: div({ class: "demo-field" }, [
    Input({ type: "email", placeholder: "tu@email.com" }),
    Input({ invalid: true, placeholder: "Campo inválido" }),
  ]),
});

demos.push({
  id: "label",
  title: "Label",
  description: "Etiqueta asociada a un control mediante htmlFor.",
  code: `Label({ htmlFor: "label-email" }, "Email")
Input({ id: "label-email", type: "email", placeholder: "tu@email.com" })`,
  example: div({ class: "demo-field" }, [
    Label({ htmlFor: "label-email" }, "Email"),
    Input({ id: "label-email", type: "email", placeholder: "tu@email.com" }),
  ]),
});

demos.push({
  id: "textarea",
  title: "Textarea",
  description: "Campo multilínea redimensionable.",
  code: `Textarea({ placeholder: "Escribe algo…" })
Textarea({ invalid: true, placeholder: "Texto inválido" })`,
  example: div({ class: "demo-field" }, [
    Textarea({ placeholder: "Escribe algo…" }),
    Textarea({ invalid: true, placeholder: "Texto inválido" }),
  ]),
});

demos.push({
  id: "kbd",
  title: "Kbd",
  description: "Teclas y atajos de teclado.",
  code: `div({ class: "demo-row" }, [
  Kbd({}, "⌘"),
  Kbd({}, "K"),
  span("para abrir la paleta"),
  Kbd({}, "Ctrl"),
  span("+"),
  Kbd({}, "Enter"),
  Kbd({}, "Esc"),
])`,
  example: div({ class: "demo-row" }, [
    Kbd({}, "⌘"),
    Kbd({}, "K"),
    span("para abrir la paleta"),
    Kbd({}, "Ctrl"),
    span("+"),
    Kbd({}, "Enter"),
    Kbd({}, "Esc"),
  ]),
});

{
  const name = signal("Ada Lovelace");
  const email = signal("ada@math.dev");
  const department = signal<string | null>("engineering");
  const framework = signal<string | null>("sigpro");
  const bio = signal("");

  const fieldDept = signal<string | null>("engineering");
  const fieldFramework = signal<string | null>("sigpro");
  const fieldBio = signal("");

  demos.push({
    id: "field",
    title: "Field",
    description:
      "Field une label + control, con descripción, error, required y float para inputs, selects, comboboxes y textareas.",
    code: `Field({ label: "Email", description: "No compartimos tu email." },
  Input({ type: "email", placeholder: "tu@email.com" }))

Field({ label: "Usuario", error: "Ese nombre ya está en uso." },
  Input({ value: "ada" }))

Field({ label: "Departamento" },
  Select({
    value: department,
    onValueChange: (v) => department(v),
    items: [
      { value: "engineering", label: "Ingeniería" },
      { value: "design", label: "Diseño" },
      { value: "product", label: "Producto" },
    ],
  }))

Field({ label: "Framework", float: true },
  Combobox({
    value: framework,
    onValueChange: (v) => framework(v),
    creatable: true,
    items: [
      { value: "sigpro", label: "SigPro" },
      { value: "react", label: "React" },
      { value: "svelte", label: "Svelte" },
    ],
  }))`,
    example: div(
      { style: "display:flex;flex-direction:column;gap:1rem;max-width:26rem" },
      [
        Field(
          { label: "Email", description: "No compartimos tu email." },
          Input({ type: "email", placeholder: "tu@email.com" }),
        ),
        Field(
          { label: "Usuario", error: "Ese nombre ya está en uso." },
          Input({ value: "ada" }),
        ),
        Field(
          { label: "Departamento" },
          Select({
            value: fieldDept,
            onValueChange: (v) => fieldDept(v),
            items: [
              { value: "engineering", label: "Ingeniería" },
              { value: "design", label: "Diseño" },
              { value: "product", label: "Producto" },
            ],
          }),
        ),
        Field(
          { label: "Framework", float: true },
          Combobox({
            value: fieldFramework,
            onValueChange: (v) => fieldFramework(v),
            creatable: true,
            items: [
              { value: "sigpro", label: "SigPro" },
              { value: "react", label: "React" },
              { value: "svelte", label: "Svelte" },
            ],
          }),
        ),
        Field(
          { label: "Biografía", float: true },
          Textarea({
            value: fieldBio,
            oninput: (e: Event) =>
              fieldBio((e.target as HTMLTextAreaElement).value),
          }),
        ),
      ],
    ),
  });

  demos.push({
    id: "form",
    title: "Form",
    description:
      "Form agrupa campos y acciones. Combínalo con FieldGroup para columnas responsivas.",
    code: `const name = signal("Ada Lovelace");
const email = signal("ada@math.dev");
const department = signal("engineering");
const framework = signal("sigpro");
const bio = signal("");

Form({
  title: "Perfil",
  description: "Estos datos aparecen en tu factura.",
  actions: [
    Button({ type: "reset", variant: "outline" }, "Cancelar"),
    Button({ type: "submit" }, "Guardar"),
  ],
  onsubmit: (e) => e.preventDefault(),
},
  FieldGroup({ columns: 2 },
    Field({ label: "Nombre", required: true },
      Input({ value: name, oninput: (e) => name(e.target.value) })),

    Field({ label: "Email", description: "No compartimos tu email." },
      Input({ type: "email", value: email,
        oninput: (e) => email(e.target.value) })),

    Field({ label: "Departamento" },
      Select({
        value: department,
        onValueChange: (v) => department(v),
        items: [
          { value: "engineering", label: "Ingeniería" },
          { value: "design", label: "Diseño" },
          { value: "product", label: "Producto" },
        ],
      })),

    Field({ label: "Framework", float: true },
      Combobox({
        value: framework,
        onValueChange: (v) => framework(v),
        creatable: true,
        items: [
          { value: "sigpro", label: "SigPro" },
          { value: "react", label: "React" },
          { value: "svelte", label: "Svelte" },
        ],
      })),
  ),

  Field({ label: "Biografía", float: true },
    Textarea({ value: bio, oninput: (e) => bio(e.target.value) })),
)`,
    example: Form(
      {
        title: "Perfil",
        description: "Estos datos aparecen en tu factura.",
        actions: [
          Button({ type: "reset", variant: "outline" }, "Cancelar"),
          Button({ type: "submit" }, "Guardar"),
        ],
        onsubmit: (e: Event) => e.preventDefault(),
      },
      FieldGroup(
        { columns: 2 },
        Field(
          { label: "Nombre", required: true },
          Input({
            value: name,
            oninput: (e: Event) =>
              name((e.target as HTMLInputElement).value),
          }),
        ),
        Field(
          { label: "Email", description: "No compartimos tu email." },
          Input({
            type: "email",
            value: email,
            oninput: (e: Event) => email((e.target as HTMLInputElement).value),
          }),
        ),
        Field(
          { label: "Departamento" },
          Select({
            value: department,
            onValueChange: (v) => department(v),
            items: [
              { value: "engineering", label: "Ingeniería" },
              { value: "design", label: "Diseño" },
              { value: "product", label: "Producto" },
            ],
          }),
        ),
        Field(
          { label: "Framework", float: true },
          Combobox({
            value: framework,
            onValueChange: (v) => framework(v),
            creatable: true,
            items: [
              { value: "sigpro", label: "SigPro" },
              { value: "react", label: "React" },
              { value: "svelte", label: "Svelte" },
            ],
          }),
        ),
      ),
      Field(
        { label: "Biografía", float: true },
        Textarea({
          value: bio,
          oninput: (e: Event) => bio((e.target as HTMLTextAreaElement).value),
        }),
      ),
    ),
  });
}

demos.push({
  id: "file-upload",
  title: "FileUpload",
  description:
    "Zona de arrastre con previsualización de imágenes, lista de archivos y subida opcional vía db().",
  code: `FileUpload({
  accept: "image/*",
  multiple: true,
  maxSize: 5 * 1024 * 1024,
  label: "Sube tus imágenes",
  hint: "PNG, JPG o WebP · máx. 5 MB",
})`,
  example: div({ style: "max-width: 28rem" }, [
    FileUpload({
      accept: "image/*",
      multiple: true,
      maxSize: 5 * 1024 * 1024,
      label: "Sube tus imágenes",
      hint: "PNG, JPG o WebP · máx. 5 MB",
    }),
  ]),
});

{
  const page = signal("inicio");
  const navItems = [
    {
      label: "Inicio",
      active: () => page() === "inicio",
      onClick: () => page("inicio"),
    },
    {
      label: "Componentes",
      active: () => page() === "componentes",
      onClick: () => page("componentes"),
    },
    {
      label: "Documentación",
      active: () => page() === "documentacion",
      onClick: () => page("documentacion"),
    },
    {
      label: "Precios",
      active: () => page() === "precios",
      onClick: () => page("precios"),
    },
  ];

  demos.push({
    id: "navbar",
    title: "NavBar",
    description:
      "Barra superior con marca, enlaces y acciones. En móvil los enlaces se colapsan en un menú desplegable.",
    code: `const page = signal("inicio");

NavBar({
  brand: "sigproui",
  items: [
    { label: "Inicio", active: () => page() === "inicio",
      onClick: () => page("inicio") },
    { label: "Componentes", active: () => page() === "componentes",
      onClick: () => page("componentes") },
    { label: "Documentación", active: () => page() === "documentacion",
      onClick: () => page("documentacion") },
    { label: "Precios", active: () => page() === "precios",
      onClick: () => page("precios") },
  ],
  actions: [
    Button({ variant: "ghost", size: "sm" }, "Entrar"),
    Button({ size: "sm" }, "Empezar"),
  ],
})`,
    example: [
      NavBar({
        brand: "sigproui",
        items: navItems,
        actions: [
          Button({ variant: "ghost", size: "sm" }, "Entrar"),
          Button({ size: "sm" }, "Empezar"),
        ],
      }),
      p({ class: "demo-state" }, () => `page = ${page()}`),
    ],
  });
}

{
  const agree = signal(false);
  demos.push({
    id: "checkbox",
    title: "Checkbox",
    description: "Controlado por signal, con estado indeterminado.",
    code: `const agree = signal(false);

Checkbox({
  checked: agree,
  onCheckedChange: (v) => agree(v),
})`,
    example: [
      h("label", { class: "demo-inline" }, [
        Checkbox({ checked: agree, onCheckedChange: (v) => agree(v) }),
        span("Acepto los términos"),
      ]),
      p({ class: "demo-state" }, () => `checked = ${agree()}`),
      h("label", { class: "demo-inline" }, [
        Checkbox({ indeterminate: true }),
        span("Indeterminado"),
      ]),
    ],
  });
}

{
  const notifications = signal(true);
  demos.push({
    id: "switch",
    title: "Switch",
    description: "Botón de dos estados con role=switch.",
    code: `const notifications = signal(true);

Switch({
  checked: notifications,
  onCheckedChange: (v) => notifications(v),
})`,
    example: [
      h("label", { class: "demo-inline" }, [
        Switch({ checked: notifications, onCheckedChange: (v) => notifications(v) }),
        span("Notificaciones"),
      ]),
      p({ class: "demo-state" }, () => `checked = ${notifications()}`),
      h("label", { class: "demo-inline" }, [
        Switch({ checked: true, disabled: true }),
        span("Deshabilitado"),
      ]),
    ],
  });
}

{
  const plan = signal<string | null>("pro");
  demos.push({
    id: "radio-group",
    title: "RadioGroup",
    description: "Grupo de radios con navegación por teclado nativa.",
    code: `const plan = signal("pro");

RadioGroup({
  value: plan,
  onValueChange: (v) => plan(v),
  items: [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
    { value: "team", label: "Team" },
  ],
})`,
    example: [
      RadioGroup({
        value: plan,
        onValueChange: (v) => plan(v),
        items: [
          { value: "free", label: "Free — 0€" },
          { value: "pro", label: "Pro — 10€" },
          { value: "team", label: "Team — 30€" },
          { value: "enterprise", label: "Enterprise (pronto)", disabled: true },
        ],
      }),
      p({ class: "demo-state" }, () => `value = ${plan() ?? "none"}`),
    ],
  });
}

{
  const bold = signal(false);
  demos.push({
    id: "toggle",
    title: "Toggle",
    description: "Botón de dos estados (aria-pressed).",
    code: `const bold = signal(false);

Toggle({
  pressed: bold,
  onPressedChange: (v) => bold(v),
}, "B")`,
    example: [
      div({ class: "demo-row" }, [
        Toggle({ pressed: bold, onPressedChange: (v) => bold(v) }, "B"),
        Toggle({ variant: "outline", pressed: true }, "Activo"),
        Toggle({ size: "sm" }, "Sm"),
        Toggle({ size: "lg" }, "Lg"),
      ]),
      p({ class: "demo-state" }, () => `pressed = ${bold()}`),
    ],
  });
}

{
  const align = signal<string | null>("left");
  const formats = signal<string[]>(["bold"]);
  demos.push({
    id: "toggle-group",
    title: "ToggleGroup",
    description: "Selección simple o múltiple.",
    code: `ToggleGroup({
  type: "single",
  value: align,
  onValueChange: (v) => align(v),
  items: [
    { value: "left", label: "Izquierda" },
    { value: "center", label: "Centro" },
    { value: "right", label: "Derecha" },
  ],
})`,
    example: [
      ToggleGroup({
        type: "single",
        value: align,
        onValueChange: (v) => align(v as string | null),
        items: [
          { value: "left", label: "Izquierda" },
          { value: "center", label: "Centro" },
          { value: "right", label: "Derecha" },
        ],
      }),
      ToggleGroup({
        type: "multiple",
        value: formats,
        onValueChange: (v) => formats(v as string[]),
        items: [
          { value: "bold", label: "B" },
          { value: "italic", label: "I" },
          { value: "underline", label: "U" },
        ],
      }),
      p({ class: "demo-state" }, () => `align = ${align() ?? "-"} · formats = [${formats().join(", ")}]`),
    ],
  });
}

{
  demos.push({
    id: "progress",
    title: "Progress",
    description: "Barra de progreso determinada o indeterminada.",
    code: `Progress({ value: 60 })
Progress({ value: null })`,
    example: [
      Progress({ value: 60 }),
      Progress({ value: null }),
      p({ class: "demo-state" }, "60%"),
    ],
  });
}

{
  const level = signal(35);
  demos.push({
    id: "slider",
    title: "Slider",
    description: "Control deslizante accesible con teclado y flechas.",
    code: `const level = signal(35);

Slider({ value: level, onValueChange: (v) => level(v) })`,
    example: [
      Slider({ value: level, onValueChange: (v) => level(v) }),
      p({ class: "demo-state" }, () => `${level()}%`),
    ],
  });
}

{
  const framework = signal<string | null>(null);
  demos.push({
    id: "select",
    title: "Select",
    description:
      "Listbox accesible: flechas, Home/End, Enter/Espacio y typeahead. Se cierra con Escape o click fuera.",
    code: `const framework = signal(null);

Select({
  value: framework,
  onValueChange: (v) => framework(v),
  placeholder: "Elige framework…",
  items: [
    { value: "sigpro", label: "SigPro" },
    { value: "react", label: "React" },
    { value: "svelte", label: "Svelte" },
    { value: "vue", label: "Vue", disabled: true },
  ],
})`,
    example: [
      div({ class: "demo-field" }, [
        Select({
          value: framework,
          onValueChange: (v) => framework(v),
          placeholder: "Elige framework…",
          items: [
            { value: "sigpro", label: "SigPro" },
            { value: "react", label: "React" },
            { value: "svelte", label: "Svelte" },
            { value: "vue", label: "Vue (deshabilitado)", disabled: true },
          ],
        }),
      ]),
      p({ class: "demo-state" }, () => `value = ${framework() ?? "none"}`),
    ],
  });
}

{
  const open = signal(false);
  demos.push({
    id: "dialog",
    title: "Dialog",
    description:
      "Modal centrado: focus trap, scroll lock, Escape y click fuera para cerrar.",
    code: `const open = signal(false);

Dialog({
  open,
  onOpenChange: (v) => open(v),
  title: "¿Guardar cambios?",
  description: "Esta acción actualizará tu perfil.",
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
    Button({ onclick: () => open(false) }, "Guardar"),
  ],
  children: p("Contenido del diálogo…"),
})`,
    example: [
      Button({ onclick: () => open(true) }, "Abrir dialog"),
      Dialog({
        open,
        onOpenChange: (v) => open(v),
        title: "¿Guardar cambios?",
        description: "Esta acción actualizará tu perfil.",
        footer: [
          Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
          Button({ onclick: () => open(false) }, "Guardar"),
        ],
        children: p("Contenido del diálogo…"),
      }),
    ],
  });
}

{
  const open = signal(false);
  demos.push({
    id: "alert-dialog",
    title: "AlertDialog",
    description: "Confirmación bloqueante: sin botón de cierre, Escape deshabilitado.",
    code: `AlertDialog({
  open,
  onOpenChange: (v) => open(v),
  title: "¿Eliminar proyecto?",
  description: "Esta acción no se puede deshacer.",
  footer: [
    Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
    Button({ variant: "destructive", onclick: () => open(false) }, "Eliminar"),
  ],
})`,
    example: [
      Button({ variant: "destructive", onclick: () => open(true) }, "Eliminar proyecto"),
      AlertDialog({
        open,
        onOpenChange: (v) => open(v),
        title: "¿Eliminar proyecto?",
        description: "Esta acción no se puede deshacer.",
        footer: [
          Button({ variant: "outline", onclick: () => open(false) }, "Cancelar"),
          Button({ variant: "destructive", onclick: () => open(false) }, "Eliminar"),
        ],
      }),
    ],
  });
}

{
  const sheetOpen = signal(false);
  const drawerOpen = signal(false);

  demos.push({
    id: "sheet",
    title: "Sheet",
    description: "Panel lateral con animación de entrada y cierre por fuera o Escape.",
    code: `Sheet({
  open: open,
  onOpenChange: (v) => open(v),
  side: "right", // left | right | top | bottom
  title: "Ajustes",
  children: p("Contenido del panel."),
})`,
    example: [
      Button({ variant: "outline", onclick: () => sheetOpen(true) }, "Abrir sheet"),
      Sheet({
        open: sheetOpen,
        onOpenChange: (v) => sheetOpen(v),
        side: "right",
        title: "Ajustes",
        description: "Panel lateral derecho.",
        children: p("Contenido del panel."),
      }),
    ],
  });

  demos.push({
    id: "drawer",
    title: "Drawer",
    description: "Panel inferior tipo bottom sheet, con drag handle.",
    code: `Drawer({
  open: open,
  onOpenChange: (v) => open(v),
  title: "Compartir",
  children: p("Contenido del drawer."),
})`,
    example: [
      Button({ variant: "outline", onclick: () => drawerOpen(true) }, "Abrir drawer"),
      Drawer({
        open: drawerOpen,
        onOpenChange: (v) => drawerOpen(v),
        title: "Compartir",
        description: "Bottom sheet con drag handle.",
        children: p("Contenido del drawer."),
      }),
    ],
  });
}

{
  const page = signal(3);
  demos.push({
    id: "card",
    title: "Card",
    description: "Contenedor con cabecera, cuerpo y footer opcionales.",
    code: `Card({
  title: "Plan Pro",
  description: "Acceso completo a todas las funciones.",
  content: p("Facturación mensual, cancela cuando quieras."),
  footer: [
    Button({ variant: "outline" }, "Cambiar plan"),
    Button({}, "Suscribirme"),
  ],
})`,
    example: div({ class: "demo-row" }, [
      Card({
        title: "Plan Free",
        description: "Para probar SigPro.",
        content: p("1 proyecto · comunidad"),
        footer: Button({ variant: "outline", size: "sm" }, "Elegir Free"),
      }),
      Card({
        title: "Plan Pro",
        description: "Acceso completo.",
        content: p("Proyectos ilimitados · soporte"),
        footer: Button({ size: "sm" }, "Elegir Pro"),
      }),
    ]),
  });

  demos.push({
    id: "alert",
    title: "Alert",
    description: "Avisos en línea, con variante destructiva.",
    code: `Alert({
  title: "Nueva versión disponible",
  description: "SigPro 2.2 incluye mejoras de rendimiento.",
})

Alert({
  variant: "destructive",
  title: "Error de conexión",
  description: "No se pudo contactar con el servidor.",
})`,
    example: [
      Alert({
        title: "Nueva versión disponible",
        description: "SigPro 2.2 incluye mejoras de rendimiento.",
      }),
      Alert({
        variant: "destructive",
        title: "Error de conexión",
        description: "No se pudo contactar con el servidor. Reintenta en unos segundos.",
      }),
    ],
  });

  demos.push({
    id: "avatar",
    title: "Avatar",
    description: "Imagen con fallback de iniciales y grupos solapados.",
    code: `Avatar({ alt: "Natxo CC", size: "sm" })
Avatar({ alt: "Natxo CC" })
Avatar({ alt: "Natxo CC", size: "lg" })
Avatar({ src: "/no-existe.jpg", alt: "Fallback" })

AvatarGroup({ "aria-label": "Equipo" },
  Avatar({ alt: "Ada Lovelace", size: "sm" }),
  Avatar({ alt: "Alan Turing", size: "sm" }),
  Avatar({ alt: "Grace Hopper", size: "sm" }),
  AvatarGroupCount({ size: "sm" }, "+3"))`,
    example: [
      div({ class: "demo-row" }, [
        Avatar({ alt: "Natxo CC", size: "sm" }),
        Avatar({ alt: "Natxo CC" }),
        Avatar({ alt: "Natxo CC", size: "lg" }),
        Avatar({ src: "/no-existe.jpg", alt: "Fallback" }),
      ]),
      AvatarGroup(
        { "aria-label": "Equipo" },
        Avatar({ alt: "Ada Lovelace", size: "sm" }),
        Avatar({ alt: "Alan Turing", size: "sm" }),
        Avatar({ alt: "Grace Hopper", size: "sm" }),
        AvatarGroupCount({ size: "sm" }, "+3"),
      ),
    ],
  });

  demos.push({
    id: "aspect-ratio",
    title: "AspectRatio",
    description: "Contenedor con una relación de aspecto fija.",
    code: `AspectRatio({ ratio: 4 / 3 },
  div({ style: "width:100%;height:100%;background:var(--muted)" }))`,
    example: div({ style: "max-width: 16rem" }, [
      AspectRatio(
        { ratio: 4 / 3 },
        div({
          style:
            "display:grid;place-items:center;width:100%;height:100%;background:var(--muted);color:var(--muted-foreground);font-size:.8rem",
        }, "4 / 3"),
      ),
    ]),
  });

  demos.push({
    id: "bubble",
    title: "Bubble",
    description:
      "Superficie de un mensaje con siete variantes de énfasis: default, secondary, muted, tinted, outline, ghost y destructive.",
    code: `Bubble({}, BubbleContent({}, "default"))
Bubble({ variant: "secondary" }, BubbleContent({}, "secondary"))
Bubble({ variant: "muted" }, BubbleContent({}, "muted"))
Bubble({ variant: "tinted" }, BubbleContent({}, "tinted"))
Bubble({ variant: "outline" }, BubbleContent({}, "outline"))
Bubble({ variant: "ghost" }, BubbleContent({}, "ghost"))
Bubble({ variant: "destructive" }, BubbleContent({}, "destructive"))`,
    example: div({ class: "demo-row" }, [
      Bubble({}, BubbleContent({}, "default")),
      Bubble({ variant: "secondary" }, BubbleContent({}, "secondary")),
      Bubble({ variant: "muted" }, BubbleContent({}, "muted")),
      Bubble({ variant: "tinted" }, BubbleContent({}, "tinted")),
      Bubble({ variant: "outline" }, BubbleContent({}, "outline")),
      Bubble({ variant: "ghost" }, BubbleContent({}, "ghost")),
      Bubble({ variant: "destructive" }, BubbleContent({}, "destructive")),
    ]),
  });

  demos.push({
    id: "message",
    title: "Message",
    description:
      "Mensajes con avatar, nombre, reacciones y estado de escritura. MessageGroup los apila y Bubble es la superficie visible.",
    code: `MessageGroup({},
  Message({ align: "start" },
    MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "Rocío · 10:24"),
      Bubble({ variant: "secondary" },
        BubbleContent({}, "¿Has revisado el registro? Ayer falló el deploy."),
        BubbleReactions({ "aria-label": "Reacciones: me gusta" },
          span({}, "👍"))),
    ),
  ),

  Message({ align: "end" },
    MessageAvatar({}, Avatar({ alt: "Tú", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "Tú · 10:25"),
      Bubble({ variant: "default" },
        BubbleContent({}, "Sí, acabo de subir los cambios. Prueba otra vez.")),
      MessageFooter({}, "Entregado · Leído",
        Button({ variant: "ghost", size: "sm" }, "Copiar")),
    ),
  ),

  Message({ align: "start", role: "status" },
    MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
    MessageContent({},
      MessageHeader({}, "Rocío · ahora"),
      Bubble({ variant: "secondary" },
        BubbleContent({},
          span({ class: "sp-typing" },
            span({ class: "sp-typing-dots", "aria-hidden": "true" },
              span({ class: "sp-typing-dot" }),
              span({ class: "sp-typing-dot" }),
              span({ class: "sp-typing-dot" })),
            span({ class: "sp-typing-label" }, "Escribiendo…")))),
    ),
  ),
)`,
    example: div({ style: "max-width: 34rem" }, [
      MessageGroup(
        {},
        Message(
          { align: "start" },
          MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
          MessageContent(
            {},
            MessageHeader({}, "Rocío · 10:24"),
            Bubble(
              { variant: "secondary" },
              BubbleContent({}, "¿Has revisado el registro? Ayer falló el deploy."),
              BubbleReactions(
                { "aria-label": "Reacciones: me gusta" },
                span({}, "👍"),
              ),
            ),
          ),
        ),
        Message(
          { align: "end" },
          MessageAvatar({}, Avatar({ alt: "Tú", size: "sm" })),
          MessageContent(
            {},
            MessageHeader({}, "Tú · 10:25"),
            Bubble(
              { variant: "default" },
              BubbleContent({}, "Sí, acabo de subir los cambios. Prueba otra vez."),
            ),
            MessageFooter(
              {},
              "Entregado · Leído",
              Button({ variant: "ghost", size: "sm" }, "Copiar"),
            ),
          ),
        ),
        Message(
          { align: "start", role: "status" },
          MessageAvatar({}, Avatar({ alt: "Rocío", size: "sm" })),
          MessageContent(
            {},
            MessageHeader({}, "Rocío · ahora"),
            Bubble(
              { variant: "secondary" },
              BubbleContent(
                {},
                span(
                  { class: "sp-typing" },
                  span(
                    { class: "sp-typing-dots", "aria-hidden": "true" },
                    span({ class: "sp-typing-dot" }),
                    span({ class: "sp-typing-dot" }),
                    span({ class: "sp-typing-dot" }),
                  ),
                  span({ class: "sp-typing-label" }, "Escribiendo…"),
                ),
              ),
            ),
          ),
        ),
      ),
    ]),
  });

  demos.push({
    id: "marker",
    title: "Marker",
    description:
      "Notas inline, filas con borde y separadores etiquetados para conversaciones.",
    code: `Marker({},
  MarkerIcon({}, "✓"),
  MarkerContent({}, "Exploró 4 archivos"))

Marker({ variant: "border" },
  MarkerContent({}, "Cambiado a release-candidate"))

Marker({ variant: "separator" },
  MarkerContent({}, "Hoy"))

Marker({ role: "status" },
  MarkerIcon({}, Spinner({ size: "sm" })),
  MarkerContent({}, "Compactando conversación"))`,
    example: div(
      { style: "display:flex;flex-direction:column;gap:1rem;max-width:30rem" },
      [
        Marker({}, MarkerIcon({}, "✓"), MarkerContent({}, "Exploró 4 archivos")),
        Marker(
          { variant: "border" },
          MarkerContent({}, "Cambiado a release-candidate"),
        ),
        Marker({ variant: "separator" }, MarkerContent({}, "Hoy")),
        Marker(
          { role: "status" },
          MarkerIcon({}, Spinner({ size: "sm" })),
          MarkerContent({}, "Compactando conversación"),
        ),
      ],
    ),
  });

  const people = [
    { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
    { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
    { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
  ];

  demos.push({
    id: "table",
    title: "Table",
    description: "Tabla data-driven con celdas personalizadas.",
    code: `Table({
  columns: [
    { key: "name", header: "Nombre" },
    { key: "email", header: "Email" },
    { key: "role", header: "Rol" },
    {
      key: "active",
      header: "Estado",
      cell: (row) => Badge(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Activo" : "Inactivo",
      ),
    },
  ],
  rows: people,
})`,
    example: Table({
      columns: [
        { key: "name", header: "Nombre" },
        { key: "email", header: "Email" },
        { key: "role", header: "Rol" },
        {
          key: "active",
          header: "Estado",
          cell: (row) =>
            Badge(
              { variant: row.active ? "default" : "secondary" },
              row.active ? "Activo" : "Inactivo",
            ),
        },
      ],
      rows: people,
    }),
  });

  demos.push({
    id: "tabs",
    title: "Tabs",
    description:
      "Pestañas con teclado (flechas, Home/End) y panel ARIA, en variante default o line.",
    code: `Tabs({
  items: [
    { value: "cuenta", label: "Cuenta", content: p("Ajustes de cuenta") },
    { value: "password", label: "Contraseña", content: p("Cambiar contraseña") },
  ],
})

Tabs({
  variant: "line",
  items: [
    { value: "resumen", label: "Resumen", content: p("Vista general") },
    { value: "actividad", label: "Actividad", content: p("Últimos cambios") },
  ],
})`,
    example: div({ style: "display:grid;gap:1.5rem" }, [
      Tabs({
        items: [
          {
            value: "cuenta",
            label: "Cuenta",
            content: p("Gestiona tu nombre, email y preferencias."),
          },
          {
            value: "password",
            label: "Contraseña",
            content: p("Cambia tu contraseña y revisa las sesiones activas."),
          },
          {
            value: "facturas",
            label: "Facturas",
            content: p("Historial de pagos y descargas."),
          },
        ],
      }),
      Tabs({
        variant: "line",
        items: [
          {
            value: "resumen",
            label: "Resumen",
            content: p("Vista general de la cuenta y del uso."),
          },
          {
            value: "actividad",
            label: "Actividad",
            content: p("Últimos cambios y eventos registrados."),
          },
          {
            value: "ajustes",
            label: "Ajustes",
            content: p("Preferencias y configuración avanzada."),
          },
        ],
      }),
    ]),
  });

  demos.push({
    id: "accordion",
    title: "Accordion",
    description: "Secciones expandibles, simples o múltiples.",
    code: `Accordion({
  type: "single",
  items: [
    { value: "q1", title: "¿Qué es SigPro?", content: p("Un framework reactivo…") },
    { value: "q2", title: "¿Y sigproui?", content: p("Componentes shadcn…") },
  ],
})`,
    example: Accordion({
      type: "single",
      items: [
        {
          value: "q1",
          title: "¿Qué es SigPro?",
          content: p("Un framework reactivo en vanilla JS, sin build obligatorio."),
        },
        {
          value: "q2",
          title: "¿Y sigproui?",
          content: p("El catálogo de componentes shadcn implementado sobre su reactividad."),
        },
        {
          value: "q3",
          title: "Sección deshabilitada",
          content: p("No deberías poder abrirme."),
          disabled: true,
        },
      ],
    }),
  });

  const collapsed = signal(false);
  demos.push({
    id: "collapsible",
    title: "Collapsible",
    description: "Región desplegable controlada por signal.",
    code: `const open = signal(false);

Collapsible({
  open,
  onOpenChange: (v) => open(v),
  trigger: "Detalles técnicos",
  children: p("Contenido oculto…"),
})`,
    example: [
      Collapsible({
        open: collapsed,
        onOpenChange: (v) => collapsed(v),
        trigger: "Detalles técnicos",
        children: p("Solo se renderiza el contenido cuando está abierto."),
      }),
      p({ class: "demo-state" }, () => `open = ${collapsed()}`),
    ],
  });

  demos.push({
    id: "breadcrumb",
    title: "Breadcrumb",
    description: "Ruta de navegación jerárquica.",
    code: `Breadcrumb({
  items: [
    { label: "Inicio", href: "/" },
    { label: "Componentes", href: "/componentes" },
    { label: "Breadcrumb" },
  ],
})`,
    example: Breadcrumb({
      items: [
        { label: "Inicio", href: "#" },
        { label: "Componentes", href: "#tabs" },
        { label: "Breadcrumb" },
      ],
    }),
  });

  demos.push({
    id: "pagination",
    title: "Pagination",
    description: "Paginación con ventana de páginas.",
    code: `const page = signal(3);

Pagination({ page, pageCount: 12, onPageChange: (p) => page(p) })`,
    example: [
      Pagination({
        page,
        pageCount: 12,
        onPageChange: (p) => page(p),
      }),
      p({ class: "demo-state" }, () => `page = ${page()} / 12`),
    ],
  });
}

{
  demos.push({
    id: "popover",
    title: "Popover",
    description:
      "Panel flotante anclado al trigger, con cierre por click fuera o Escape.",
    code: `Popover({
  trigger: Button({ variant: "outline" }, "Abrir popover"),
  autoFocus: true, // enfoca el primer campo al abrir
  content: div({ class: "demo-field" }, [
    Label({ htmlFor: "pop-name" }, "Nombre"),
    Input({ id: "pop-name", placeholder: "Ada Lovelace" }),
    p({ class: "demo-state" }, "autoFocus lleva el foco al input."),
  ]),
})`,
    example: div({ class: "demo-row" }, [
      Popover({
        trigger: Button({ variant: "outline" }, "Abrir popover"),
        autoFocus: true,
        content: div({ class: "demo-field" }, [
          Label({ htmlFor: "pop-name" }, "Nombre"),
          Input({ id: "pop-name", placeholder: "Ada Lovelace" }),
          p({ class: "demo-state" }, "autoFocus lleva el foco al input."),
        ]),
      }),
    ]),
  });

  demos.push({
    id: "dropdown-menu",
    title: "DropdownMenu",
    description:
      "Menú con separadores, atajos, items marcables y navegación por teclado.",
    code: `DropdownMenu({
  trigger: Button({ variant: "outline" }, "Acciones"),
  items: [
    { label: "Editar", shortcut: "⌘E", onSelect: edit },
    { label: "Duplicar", shortcut: "⌘D", onSelect: duplicate },
    "-",
    { label: "Mostrar barra lateral", checked: true },
    { label: "Archivar", disabled: true },
  ],
})`,
    example: div({ class: "demo-row" }, [
      DropdownMenu({
        trigger: Button({ variant: "outline" }, "Acciones"),
        items: [
          { label: "Editar", shortcut: "⌘E", onSelect: () => toast("Editar") },
          { label: "Duplicar", shortcut: "⌘D", onSelect: () => toast("Duplicar") },
          "-",
          { label: "Mostrar barra lateral", checked: true },
          { label: "Archivar", disabled: true },
        ],
      }),
    ]),
  });

  const contextItems: MenuEntry[] = [
    { label: "Copiar", shortcut: "⌘C", onSelect: () => toast("Copiado") },
    { label: "Cortar", shortcut: "⌘X", onSelect: () => toast("Cortado") },
    "-",
    {
      label: "Eliminar",
      onSelect: () => toast({ title: "Eliminado", variant: "destructive" }),
    },
  ];

  demos.push({
    id: "context-menu",
    title: "ContextMenu",
    description:
      "Click derecho (o tecla ContextMenu / Shift+F10) en la zona de prueba.",
    code: `ContextMenu({
  target: div({ class: "drop-zone" }, "Click derecho aquí"),
  items: [
    { label: "Copiar", shortcut: "⌘C", onSelect: copy },
    "-",
    { label: "Eliminar", onSelect: remove },
  ],
})`,
    example: ContextMenu({
      target: div(
        {
          class: "demo-context",
          tabindex: "0",
        },
        "Haz click derecho aquí",
      ),
      items: contextItems,
    }),
  });

  demos.push({
    id: "tooltip",
    title: "Tooltip · HoverCard",
    description:
      "Texto breve al pasar el ratón y tarjeta enriquecida con contenido interactivo.",
    code: `Tooltip({ content: "Guardar cambios", children: Button({ size: "icon" }, "💾") })

HoverCard({
  content: [
    p("Ada Lovelace"),
    p({ class: "demo-state" }, "Matemática · primera programadora"),
  ],
  children: Avatar({ alt: "Ada Lovelace" }),
})`,
    example: [
      div({ class: "demo-row" }, [
        Tooltip({
          content: "Guardar cambios",
          children: Button({ size: "icon", "aria-label": "Guardar" }, "💾"),
        }),
        Tooltip({
          content: "Eliminar definitivamente",
          side: "bottom",
          children: Button(
            { variant: "destructive", size: "icon", "aria-label": "Eliminar" },
            "🗑",
          ),
        }),
        HoverCard({
          content: [
            h("strong", {}, "Ada Lovelace"),
            p(
              { class: "demo-state" },
              "Matemática británica, primera programadora de la historia.",
            ),
            Button({ size: "sm", variant: "outline" }, "Ver perfil"),
          ],
          children: Avatar({ alt: "Ada Lovelace" }),
        }),
      ]),
    ],
  });

  const commandItems = [
    { value: "inicio", label: "Ir a inicio", group: "Navegación", shortcut: "G H" },
    { value: "docs", label: "Abrir documentación", group: "Navegación", shortcut: "G D" },
    { value: "perfil", label: "Editar perfil", group: "Cuenta" },
    { value: "tema", label: "Cambiar tema", group: "Cuenta", shortcut: "⌘T" },
    { value: "salir", label: "Cerrar sesión", group: "Cuenta", disabled: true },
  ];
  const commandOpen = signal(false);

  demos.push({
    id: "command",
    title: "Command",
    description:
      "Paleta de comandos con búsqueda, grupos, atajos y navegación con teclado.",
    code: `Command({
  items: [
    { value: "inicio", label: "Ir a inicio", group: "Navegación" },
    { value: "perfil", label: "Editar perfil", group: "Cuenta" },
  ],
  onSelect: (value) => toast(value),
})

CommandDialog({
  open: commandOpen,
  onOpenChange: (v) => commandOpen(v),
  items,
  onSelect: (value) => toast(value),
})`,
    example: [
      Command({
        items: commandItems,
        onSelect: (v) => toast(`Comando: ${v}`),
      }),
      div({ class: "demo-row" }, [
        Button(
          { variant: "outline", onclick: () => commandOpen(true) },
          "Abrir CommandDialog",
        ),
      ]),
      CommandDialog({
        open: commandOpen,
        onOpenChange: (v) => commandOpen(v),
        items: commandItems,
        placeholder: "Escribe un comando…",
        onSelect: (v) => toast(`Ejecutado: ${v}`),
      }),
    ],
  });

  const eventToast = (): number =>
    toast({
      title: "Evento creado",
      description: "domingo, 3 de diciembre a las 9:00",
      action: {
        label: "Deshacer",
        onClick: () => toast("Evento deshecho"),
      },
    });

  demos.push({
    id: "toast",
    title: "Toast",
    description:
      "Se apilan verticalmente en la esquina. Con duración muestran una mini barra de progreso; persistent los deja fijos hasta cerrarlos.",
    code: `const eventToast = () => toast({
  title: "Evento creado",
  description: "domingo, 3 de diciembre a las 9:00",
  action: {
    label: "Deshacer",
    onClick: () => toast("Evento deshecho"),
  },
});

div({ class: "demo-row" }, [
  Button({ onclick: () => toast("Enlace copiado") }, "Toast simple"),

  Button({ variant: "outline", onclick: eventToast }, "Con acción"),

  Button({
    variant: "outline",
    onclick: () => {
      eventToast();
      eventToast();
      eventToast();
    },
  }, "3 seguidas"),

  Button({
    variant: "outline",
    onclick: () => toast({
      title: "Se cierra en 8s",
      description: "Tiempo de lectura ampliado.",
      duration: 8000,
    }),
  }, "8 segundos"),

  Button({
    variant: "outline",
    onclick: () => toast({
      title: "Fijo",
      description: "Hasta que lo cierres manualmente.",
      persistent: true,
    }),
  }, "Fijo"),

  Button({
    variant: "outline",
    onclick: () => toast({
      title: "Cambios guardados",
      description: "Tu perfil se actualizó correctamente.",
      variant: "success",
    }),
  }, "Success"),

  Button({
    variant: "destructive",
    onclick: () => toast({
      title: "Error al guardar",
      description: "Revisa tu conexión e inténtalo de nuevo.",
      variant: "destructive",
    }),
  }, "Destructivo"),
])`,
    example: div({ class: "demo-row" }, [
      Button({ variant: "outline", onclick: () => toast("Enlace copiado") }, "Toast simple"),
      Button({ variant: "outline", onclick: eventToast }, "Con acción"),
      Button(
        {
          variant: "outline",
          onclick: () => {
            eventToast();
            eventToast();
            eventToast();
          },
        },
        "3 seguidas",
      ),
      Button(
        {
          variant: "outline",
          onclick: () =>
            toast({
              title: "Se cierra en 8s",
              description: "Tiempo de lectura ampliado.",
              duration: 8000,
            }),
        },
        "8 segundos",
      ),
      Button(
        {
          variant: "outline",
          onclick: () =>
            toast({
              title: "Fijo",
              description: "Hasta que lo cierres manualmente.",
              persistent: true,
            }),
        },
        "Fijo",
      ),
      Button(
        {
          variant: "outline",
          onclick: () =>
            toast({
              title: "Cambios guardados",
              description: "Tu perfil se actualizó correctamente.",
              variant: "success",
            }),
        },
        "Success",
      ),
      Button(
        {
          variant: "destructive",
          onclick: () =>
            toast({
              title: "Error al guardar",
              description: "Revisa tu conexión e inténtalo de nuevo.",
              variant: "destructive",
            }),
        },
        "Destructivo",
      ),
    ]),
  });
}

{
  const date = signal<Date | null>(new Date());
  demos.push({
    id: "calendar",
    title: "Calendar",
    description:
      "Rejilla mensual de días con selección simple. Las dobles flechas cambian de año.",
    code: `const date = signal(new Date());

Calendar({
  value: date,
  onValueChange: (d) => date(d),
})`,
    example: [
      Calendar({ value: date, onValueChange: (d) => date(d) }),
      p({ class: "demo-state" }, () =>
        `value = ${date() ? (date() as Date).toDateString() : "null"}`,
      ),
    ],
  });

  const pickerDate = signal<Date | null>(null);
  demos.push({
    id: "date-picker",
    title: "DatePicker",
    description:
      "Campo que muestra la fecha y abre el calendario. weekStartsOn elige el primer día de la semana (0 = domingo … 6 = sábado).",
    code: `const date = signal<Date | null>(null);

DatePicker({
  value: date,
  onValueChange: (d) => date(d),
})

DatePicker({
  value: date,
  onValueChange: (d) => date(d),
  weekStartsOn: 1, // lunes
})`,
    example: [
      div({ class: "demo-row" }, [
        DatePicker({
          value: pickerDate,
          onValueChange: (d) => pickerDate(d),
          placeholder: "Domingo primero",
        }),
        DatePicker({
          value: pickerDate,
          onValueChange: (d) => pickerDate(d),
          placeholder: "Lunes primero",
          weekStartsOn: 1,
        }),
      ]),
      p({ class: "demo-state" }, () =>
        `value = ${pickerDate() ? (pickerDate() as Date).toDateString() : "null"}`,
      ),
    ],
  });

  const now = new Date();
  const daysAgo = (n: number): Date =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  const today = daysAgo(0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const range = signal<DateRange | null>({ from: daysAgo(3), to: today });

  demos.push({
    id: "date-picker-range",
    title: "DatePickerRange",
    description:
      "Haz clic en la fecha inicial y luego en la final; al pasar el ratón se previsualiza el rango. En pantallas estrechas los presets pasan a una fila superior desplazable.",
    code: `const range = signal<DateRange | null>({
  from: daysAgo(3),
  to: today,
});

DatePickerRange({
  value: range,
  onValueChange: (r) => range(r),
  presets: [
    { label: "Hoy", range: () => ({ from: today, to: today }) },
    { label: "Últimos 7 días", range: () => ({ from: daysAgo(6), to: today }) },
    { label: "Este mes", range: () => ({ from: monthStart, to: today }) },
  ],
})`,
    example: [
      div({ class: "demo-row" }, [
        DatePickerRange({
          value: range,
          onValueChange: (r) => range(r),
          presets: [
            { label: "Hoy", range: () => ({ from: today, to: today }) },
            {
              label: "Últimos 7 días",
              range: () => ({ from: daysAgo(6), to: today }),
            },
            {
              label: "Este mes",
              range: () => ({ from: monthStart, to: today }),
            },
          ],
        }),
      ]),
      p({ class: "demo-state" }, () => {
        const r = range();
        if (!r?.from && !r?.to) return "range = null";
        if (!r?.from || !r?.to) {
          return `range = ${(r.from ?? r.to)!.toLocaleDateString()} → … (elige la fecha final)`;
        }
        return `range = ${r.from.toLocaleDateString()} → ${r.to.toLocaleDateString()}`;
      }),
    ],
  });

  const framework = signal<string | null>(null);
  demos.push({
    id: "combobox",
    title: "Combobox",
    description:
      "Select con búsqueda: escribe para filtrar y Enter para elegir. Con creatable puedes añadir un valor que no esté en la lista.",
    code: `const framework = signal(null);

Combobox({
  value: framework,
  onValueChange: (v) => framework(v),
  placeholder: "Elige framework…",
  creatable: true,
  items: [
    { value: "sigpro", label: "SigPro" },
    { value: "react", label: "React" },
    { value: "svelte", label: "Svelte" },
  ],
})`,
    example: [
      Combobox({
        value: framework,
        onValueChange: (v) => framework(v),
        placeholder: "Elige framework…",
        creatable: true,
        items: [
          { value: "sigpro", label: "SigPro" },
          { value: "react", label: "React" },
          { value: "svelte", label: "Svelte" },
          { value: "vue", label: "Vue (deshabilitado)", disabled: true },
        ],
      }),
      p({ class: "demo-state" }, () => `value = ${framework() ?? "none"}`),
    ],
  });

  const otp = signal("");
  demos.push({
    id: "input-otp",
    title: "InputOTP",
    description:
      "Código de un solo uso: auto-avance, Backspace y pegado completo.",
    code: `const otp = signal("");

InputOTP({
  value: otp,
  onValueChange: (v) => otp(v),
  length: 6,
  separatorAfter: 3,
})`,
    example: [
      InputOTP({
        value: otp,
        onValueChange: (v) => otp(v),
        length: 6,
        separatorAfter: 3,
      }),
      p({ class: "demo-state" }, () => `code = ${otp() || "—"}`),
    ],
  });

  demos.push({
    id: "resizable",
    title: "Resizable",
    description:
      "Dos paneles redimensionables con ratón o flechas (Shift = pasos grandes).",
    code: `Resizable({
  first: div({ class: "pane" }, "Panel A"),
  second: div({ class: "pane" }, "Panel B"),
  defaultSize: 40,
  min: 20,
  max: 80,
})`,
    example: Resizable({
      first: div(
        {
          style:
            "display:grid;place-items:center;min-height:9rem;height:100%;background:var(--muted);color:var(--muted-foreground);font-size:.8rem",
        },
        "Panel A",
      ),
      second: div(
        {
          style:
            "display:grid;place-items:center;min-height:9rem;height:100%;background:var(--accent);color:var(--accent-foreground);font-size:.8rem",
        },
        "Panel B",
      ),
      defaultSize: 40,
    }),
  });

  demos.push({
    id: "menubar",
    title: "Menubar",
    description: "Barra de menús de aplicación con submenús y atajos.",
    code: `Menubar({
  menus: [
    { label: "Archivo", items: [
      { label: "Nuevo", shortcut: "⌘N", onSelect: create },
      "-",
      { label: "Salir", onSelect: quit },
    ]},
    { label: "Editar", items: [
      { label: "Deshacer", shortcut: "⌘Z" },
      { label: "Rehacer", shortcut: "⇧⌘Z" },
    ]},
  ],
})`,
    example: div({ class: "demo-row" }, [
      Menubar({
        menus: [
          {
            label: "Archivo",
            items: [
              { label: "Nuevo", shortcut: "⌘N", onSelect: () => toast("Nuevo") },
              { label: "Abrir…", shortcut: "⌘O", onSelect: () => toast("Abrir") },
              "-",
              { label: "Salir", onSelect: () => toast("Salir") },
            ],
          },
          {
            label: "Editar",
            items: [
              { label: "Deshacer", shortcut: "⌘Z", onSelect: () => toast("Deshacer") },
              { label: "Rehacer", shortcut: "⇧⌘Z", disabled: true },
            ],
          },
          {
            label: "Ver",
            items: [
              { label: "Barra lateral", checked: true },
              { label: "Pantalla completa" },
            ],
          },
        ],
      }),
    ]),
  });

  demos.push({
    id: "navigation-menu",
    title: "NavigationMenu",
    description: "Navegación horizontal con enlaces y submenús.",
    code: `NavigationMenu({
  items: [
    { label: "Inicio", href: "#", active: true },
    { label: "Productos", items: [
      { label: "Componentes", onSelect: open },
      { label: "Plantillas", onSelect: open },
    ]},
  ],
})`,
    example: [
      NavigationMenu({
        items: [
          { label: "Inicio", href: "#", active: true },
          { label: "Documentación", href: "#command" },
          {
            label: "Productos",
            items: [
              { label: "Componentes", onSelect: () => toast("Componentes") },
              { label: "Plantillas", onSelect: () => toast("Plantillas") },
              "-",
              { label: "Precios", onSelect: () => toast("Precios") },
            ],
          },
          { label: "Blog", href: "#toast" },
        ],
      }),
    ],
  });

  demos.push({
    id: "carousel",
    title: "Carousel",
    description: "Slider con flechas, puntos y navegación por teclado.",
    code: `Carousel({
  label: "Novedades",
  slides: [
    p("Diapositiva 1"),
    p("Diapositiva 2"),
    p("Diapositiva 3"),
  ],
})`,
    example: Carousel({
      label: "Novedades",
      slides: [
        div({}, [
          h("h3", { style: "margin:0 0 .375rem" }, "Diapositiva 1"),
          p({ style: "margin:0;color:var(--muted-foreground)" }, "Reactividad fina, sin Virtual DOM."),
        ]),
        div({}, [
          h("h3", { style: "margin:0 0 .375rem" }, "Diapositiva 2"),
          p({ style: "margin:0;color:var(--muted-foreground)" }, "Componentes auto-estilizados con tokens shadcn."),
        ]),
        div({}, [
          h("h3", { style: "margin:0 0 .375rem" }, "Diapositiva 3"),
          p({ style: "margin:0;color:var(--muted-foreground)" }, "Cero dependencias en runtime."),
        ]),
      ],
    }),
  });

  demos.push({
    id: "chart",
    title: "Chart",
    description: "Gráficos SVG ligeros que usan los tokens --chart-*.",
    code: `Chart({
  data: [
    { label: "Ene", value: 32 },
    { label: "Feb", value: 48 },
    { label: "Mar", value: 61 },
    { label: "Abr", value: 55 },
    { label: "May", value: 78 },
  ],
})

Chart({ type: "line", data })`,
    example: [
      Chart({
        data: [
          { label: "Ene", value: 32 },
          { label: "Feb", value: 48 },
          { label: "Mar", value: 61 },
          { label: "Abr", value: 55 },
          { label: "May", value: 78 },
        ],
      }),
      Chart({
        type: "line",
        data: [
          { label: "Ene", value: 12 },
          { label: "Feb", value: 28 },
          { label: "Mar", value: 22 },
          { label: "Abr", value: 46 },
          { label: "May", value: 58 },
        ],
      }),
    ],
  });

  const team = [
    { name: "Ada Lovelace", email: "ada@math.dev", role: "Admin", active: true },
    { name: "Alan Turing", email: "alan@bletchley.uk", role: "Editor", active: true },
    { name: "Grace Hopper", email: "grace@navy.mil", role: "Viewer", active: false },
    { name: "Linus Torvalds", email: "linus@kernel.org", role: "Editor", active: true },
    { name: "Margaret Hamilton", email: "margaret@apollo.nasa", role: "Admin", active: true },
    { name: "Barbara Liskov", email: "barbara@mit.edu", role: "Viewer", active: false },
  ];

  demos.push({
    id: "data-table",
    title: "DataTable",
    description: "Tabla con filtro, ordenación por columna y paginación.",
    code: `DataTable({
  columns: [
    { key: "name", header: "Nombre", sortable: true },
    { key: "email", header: "Email", sortable: true },
    { key: "role", header: "Rol" },
    {
      key: "active",
      header: "Estado",
      cell: (row) => Badge(
        { variant: row.active ? "default" : "secondary" },
        row.active ? "Activo" : "Inactivo",
      ),
    },
  ],
  rows: team,
  filterKey: "name",
  pageSize: 4,
})`,
    example: DataTable({
      columns: [
        { key: "name", header: "Nombre", sortable: true },
        { key: "email", header: "Email", sortable: true },
        { key: "role", header: "Rol" },
        {
          key: "active",
          header: "Estado",
          cell: (row) =>
            Badge(
              { variant: row.active ? "default" : "secondary" },
              row.active ? "Activo" : "Inactivo",
            ),
        },
      ],
      rows: team,
      filterKey: "name",
      pageSize: 4,
    }),
  });

  demos.push({
    id: "sidebar",
    title: "Sidebar",
    description: "Layout con barra lateral colapsable y contenido principal.",
    code: `Sidebar({
  header: "Acme",
  items: [
    { label: "Inicio", icon: "🏠", active: true },
    { label: "Proyectos", icon: "📁" },
    { label: "Equipo", icon: "👥" },
    { label: "Ajustes", icon: "⚙️" },
  ],
  footer: Button({ variant: "ghost", size: "sm" }, "Cerrar sesión"),
  children: p("Contenido principal…"),
})`,
    example: Sidebar({
      header: "Acme",
      items: [
        { label: "Inicio", icon: "🏠", active: true },
        { label: "Proyectos", icon: "📁" },
        { label: "Equipo", icon: "👥" },
        { label: "Ajustes", icon: "⚙️" },
      ],
      footer: Button({ variant: "ghost", size: "sm" }, "Cerrar sesión"),
      children: [
        h("h3", { style: "margin:0 0 .5rem" }, "Contenido principal"),
        p(
          { style: "margin:0;color:var(--muted-foreground)" },
          "Colapsa la barra con ☰; los labels se ocultan y queda solo el icono.",
        ),
      ],
    }),
  });
}

demos.push({
  id: "separator",
  title: "Separator",
  description: "Divisores horizontales y verticales.",
  code: `Separator()

div({ class: "demo-split" }, [
  span("Uno"),
  Separator({ orientation: "vertical" }),
  span("Dos"),
  Separator({ orientation: "vertical" }),
  span("Tres"),
])`,
  example: [
    Separator(),
    div({ class: "demo-split" }, [
      span("Uno"),
      Separator({ orientation: "vertical" }),
      span("Dos"),
      Separator({ orientation: "vertical" }),
      span("Tres"),
    ]),
  ],
});

demos.push({
  id: "skeleton",
  title: "Skeleton",
  description: "Placeholders de carga con animación pulse.",
  code: `Skeleton({ style: { width: "12rem", height: "1rem" } })
Skeleton({ style: { width: "100%", height: "5rem" } })`,
  example: div({ class: "demo-skeleton-stack" }, [
    Skeleton({ style: { width: "12rem", height: "1rem" } }),
    Skeleton({ style: { width: "18rem", height: "1rem" } }),
    Skeleton({ style: { width: "100%", height: "4rem" } }),
  ]),
});

demos.push({
  id: "spinner",
  title: "Spinner",
  description:
    "Indicador de carga con tamaños y uso dentro de botones o badges.",
  code: `Spinner({ size: "sm" })
Spinner()
Spinner({ size: "lg" })

Button({ disabled: true },
  Spinner({ size: "sm" }),
  "Procesando…")

Badge({ variant: "secondary" },
  Spinner({ size: "sm" }),
  "Sincronizando")`,
  example: div({ class: "demo-row", style: "align-items:center" }, [
    Spinner({ size: "sm" }),
    Spinner(),
    Spinner({ size: "lg" }),
    Button({ disabled: true }, Spinner({ size: "sm" }), "Procesando…"),
    Badge(
      { variant: "secondary" },
      Spinner({ size: "sm" }),
      "Sincronizando",
    ),
  ]),
});

const traceCheckIcon = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.75",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "m8.5 12.5 2.5 2.5 4.5-5" }),
    ],
  );

const traceAlertIcon = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.75",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "M12 7.5v5.5" }),
      h("path", { d: "M12 16.5h.01" }),
    ],
  );

const traceGlobeIcon = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.75",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "M3.5 12h17" }),
      h("path", {
        d: "M12 3.5c2.4 2.3 3.7 5.2 3.7 8.5s-1.3 6.2-3.7 8.5c-2.4-2.3-3.7-5.2-3.7-8.5S9.6 5.8 12 3.5Z",
      }),
    ],
  );

demos.push({
  id: "trace",
  title: "Trace",
  description:
    "Pasos de un agente con icono de estado, título y detalle expandible.",
  code: `Trace({},
  TraceCollapsible({},
    TraceCollapsibleTrigger({},
      TraceLine({},
        TraceIcon({}, CheckIcon()),
        TraceTitle({}, "Thought for 5s"))),
    TraceCollapsibleContent({},
      "Revisó el error de instalación en CI.")),

  TraceCollapsible({},
    TraceCollapsibleTrigger({},
      TraceLine({},
        TraceIcon({}, CheckIcon()),
        TraceTitle({}, "Ran pnpm --version"))),
    TraceCollapsibleContent({},
      h("pre", { class: "sp-trace-code" }, "10.0.0"))),

  TraceCollapsible({ defaultOpen: true },
    TraceCollapsibleTrigger({},
      TraceLine({},
        TraceIcon({}, CheckIcon()),
        TraceTitle({},
          "Ran git diff --stat HEAD~1 -- package.json pnpm-lock.yaml"))),
    TraceCollapsibleContent({},
      h("pre", { class: "sp-trace-code" },
        "package.json | 2 +-\\n" +
        "1 file changed, 1 insertion(+), 1 deletion(-)"))),

  TraceCollapsible({},
    TraceCollapsibleTrigger({},
      TraceLine({ status: "error" },
        TraceIcon({}, AlertIcon()),
        TraceTitle({}, "Failed to run pnpm install --frozen-lockfile"))),
    TraceCollapsibleContent({},
      h("pre", { class: "sp-trace-code" },
        "ERR_PNPM_OUTDATED_LOCKFILE\\n" +
        "Cannot install with frozen-lockfile"))),

  TraceCollapsible({},
    TraceCollapsibleTrigger({},
      TraceLine({},
        TraceIcon({}, GlobeIcon()),
        TraceTitle({}, "Used 2 sources"))),
    TraceCollapsibleContent({},
      "pnpm.io · docs.astro.build")))`,
  example: div({ style: "max-width: 24rem" }, [
    Trace(
      {},
      TraceCollapsible(
        {},
        TraceCollapsibleTrigger(
          {},
          TraceLine(
            {},
            TraceIcon({}, traceCheckIcon()),
            TraceTitle({}, "Thought for 5s"),
          ),
        ),
        TraceCollapsibleContent({}, "Revisó el error de instalación en CI."),
      ),
      TraceCollapsible(
        {},
        TraceCollapsibleTrigger(
          {},
          TraceLine(
            {},
            TraceIcon({}, traceCheckIcon()),
            TraceTitle({}, "Ran pnpm --version"),
          ),
        ),
        TraceCollapsibleContent(
          {},
          h("pre", { class: "sp-trace-code" }, "10.0.0"),
        ),
      ),
      TraceCollapsible(
        { defaultOpen: true },
        TraceCollapsibleTrigger(
          {},
          TraceLine(
            {},
            TraceIcon({}, traceCheckIcon()),
            TraceTitle(
              {},
              "Ran git diff --stat HEAD~1 -- package.json pnpm-lock.yaml",
            ),
          ),
        ),
        TraceCollapsibleContent(
          {},
          h(
            "pre",
            { class: "sp-trace-code" },
            "package.json | 2 +-\n" +
              "1 file changed, 1 insertion(+), 1 deletion(-)",
          ),
        ),
      ),
      TraceCollapsible(
        {},
        TraceCollapsibleTrigger(
          {},
          TraceLine(
            { status: "error" },
            TraceIcon({}, traceAlertIcon()),
            TraceTitle({}, "Failed to run pnpm install --frozen-lockfile"),
          ),
        ),
        TraceCollapsibleContent(
          {},
          h(
            "pre",
            { class: "sp-trace-code" },
            "ERR_PNPM_OUTDATED_LOCKFILE\n" +
              "Cannot install with frozen-lockfile",
          ),
        ),
      ),
      TraceCollapsible(
        {},
        TraceCollapsibleTrigger(
          {},
          TraceLine(
            {},
            TraceIcon({}, traceGlobeIcon()),
            TraceTitle({}, "Used 2 sources"),
          ),
        ),
        TraceCollapsibleContent({}, "pnpm.io · docs.astro.build"),
      ),
    ),
  ]),
});

/* --------------------------------------------------------------- layout -- */

const hero = section({ class: "hero" }, [
  h1("Componentes shadcn, nativos para SigPro"),
  p(
    "Reactivos, auto-estilizados y sin Tailwind. Importa los CSS una vez y usa los componentes: el tema se controla con variables (--primary, --radius…) compatibles con shadcn.",
  ),
  codeBlock(`import "sigproui/theme.css";
import "sigproui/components.css";
import { Button } from "sigproui";

Button({ variant: "default", onclick: () => toast("¡Hola!") }, "Click me")`),
]);

const demoSection = (d: Demo): Element =>
  section({ id: d.id, class: "demo" }, [
    header({ class: "demo-head" }, [h2({}, d.title), p({ class: "demo-desc" }, d.description)]),
    div({ class: "demo-preview" }, d.example),
    codeBlock(d.code),
  ]);

const app = (): Element => {
  const migrated = new Set(pages.map((page) => page.id));
  const legacy = demos
    .filter((d) => !migrated.has(d.id))
    .map((d) => ({ id: d.id, title: d.title, element: demoSection(d) }));
  const documented = pages.map((page) => ({
    id: page.id,
    title: page.title,
    element: renderComponentPage(page),
  }));
  const entries = [...legacy, ...documented].sort((a, b) =>
    a.title.localeCompare(b.title, "es", { sensitivity: "base" }),
  );
  return div({ class: "docs" }, [
    header({ class: "docs-header" }, [
      a({ class: "docs-title", href: "#" }, [
        h("strong", {}, "sigproui"),
        span("· shadcn para SigPro"),
      ]),
      Button(
        {
          variant: "outline",
          size: "sm",
          onclick: () => theme(theme() === "dark" ? "light" : "dark"),
        },
        () => (theme() === "dark" ? "☀ Tema claro" : "☾ Tema oscuro"),
      ),
    ]),
    div({ class: "docs-body" }, [
      aside({ class: "docs-nav" }, [
        p({ class: "docs-nav-title" }, "Componentes"),
        ul({}, entries.map((entry) => li({}, a({ href: `#${entry.id}` }, entry.title)))),
      ]),
      main({ class: "docs-main" }, [hero, ...entries.map((entry) => entry.element)]),
    ]),
    Toaster(),
  ]);
};

mount(app, "#app");
