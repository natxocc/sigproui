import { signal } from "sigpro";
import {
  Button,
  Combobox,
  Field,
  FieldGroup,
  Form,
  Input,
  Select,
  Textarea,
} from "../../src/index.ts";
import type { ComponentPage } from "../page.ts";

const name = signal("Ada Lovelace");
const email = signal("ada@math.dev");
const department = signal<string | null>("engineering");
const framework = signal<string | null>("sigpro");
const bio = signal("");

export const formPage: ComponentPage = {
  id: "form",
  title: "Form",
  description:
    "Form agrupa campos y acciones. Combínalo con FieldGroup para columnas responsivas.",
  examples: [
    {
      title: "Formulario de perfil",
      code: `Form({
  title: "Perfil",
  description: "Estos datos aparecen en tu factura.",
  actions: [
    Button({ type: "reset", variant: "outline" }, "Cancelar"),
    Button({ type: "submit" }, "Guardar"),
  ],
  onsubmit: (e) => e.preventDefault(),
},
  FieldGroup({ columns: 2 },
    Field({ label: "Nombre", required: true }, Input({ value: name })),
    Field({ label: "Email" }, Input({ type: "email", value: email })),
  ),
  Field({ label: "Biografía", float: true }, Textarea({ value: bio })),
)`,
      element: Form(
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
              oninput: (e: Event) => name((e.target as HTMLInputElement).value),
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
    },
  ],
  options: [
    {
      name: "title / description",
      type: "Child",
      description: "Cabecera del formulario.",
    },
    {
      name: "actions",
      type: "Child | Child[]",
      description: "Botones de acción al pie.",
    },
    {
      name: "onsubmit / onreset",
      type: "Event handlers",
      description: "Listeners nativos del <form>.",
    },
    {
      name: "FieldGroup columns",
      type: "number",
      description: "Columnas responsivas del grupo de campos.",
    },
  ],
};
