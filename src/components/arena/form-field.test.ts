import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ARENA_CONTROL_CLASS,
  ArenaField,
  ArenaFormActions,
  ArenaFormAlert,
  ArenaInput,
  ArenaSelect,
  buildFieldAria,
} from "./form-field";

describe("Arena shadcn form primitives", () => {
  it("prevents vertical text clipping and hardcoded dark color-scheme", () => {
    expect(ARENA_CONTROL_CLASS).toContain("py-0");
    expect(ARENA_CONTROL_CLASS).toContain("h-11");
    expect(ARENA_CONTROL_CLASS).not.toContain("color-scheme:dark");
  });

  it("composes shadcn Field + Input and wires id, aria-invalid, and aria-describedby", () => {
    const html = renderToStaticMarkup(
      createElement(
        ArenaField,
        {
          id: "competition",
          label: "Competição",
          error: "Indica a competição",
          hint: "Ex.: Campeonato Distrital",
        },
        createElement(ArenaInput, { value: "", readOnly: true }),
      ),
    );

    expect(html).toContain('data-slot="field"');
    expect(html).toContain('data-slot="field-label"');
    expect(html).toContain('data-slot="input"');
    expect(html).toContain('data-slot="field-error"');
    expect(html).toContain('for="competition"');
    expect(html).toContain('id="competition"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="competition-error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Indica a competição");
  });

  it("composes shadcn SelectTrigger with combobox semantics, placeholder, and hint", () => {
    const html = renderToStaticMarkup(
      createElement(
        ArenaField,
        {
          id: "opponent",
          label: "Adversário",
          hint: "Escolhe o adversário",
        },
        createElement(ArenaSelect, {
          value: "",
          onValueChange: () => {},
          placeholder: "Ainda sem adversários",
          options: [{ value: 1, label: "FC Porto" }],
        }),
      ),
    );

    expect(html).toContain('data-slot="select-trigger"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('id="opponent"');
    expect(html).toContain('aria-describedby="opponent-hint"');
    expect(html).toContain("Ainda sem adversários");
    expect(html).toContain("<svg");
  });

  it("submits the real value of an uncontrolled select, never the empty sentinel", () => {
    const render = (defaultValue?: string) =>
      renderToStaticMarkup(
        createElement(ArenaSelect, {
          name: "position",
          defaultValue,
          emptyOptionLabel: "Sem posição",
          options: [{ value: "gk", label: "Guarda-redes" }],
        }),
      );

    expect(render()).toContain('type="hidden" name="position" value=""');
    expect(render()).toContain("Sem posição");
    expect(render("gk")).toContain('type="hidden" name="position" value="gk"');
    expect(render("gk")).toContain("Guarda-redes");
  });

  it("renders a linked datalist when ArenaInput receives suggestions", () => {
    const html = renderToStaticMarkup(
      createElement(
        ArenaField,
        { id: "comp", label: "Competição" },
        createElement(ArenaInput, {
          value: "",
          readOnly: true,
          suggestions: ["Campeonato Distrital", "Taça"],
        }),
      ),
    );

    expect(html).toContain('list="comp-list"');
    expect(html).toContain('<datalist id="comp-list">');
    expect(html).toContain('value="Campeonato Distrital"');
    expect(html).toContain('value="Taça"');
  });

  it("combines hint and extra describedBy IDs in buildFieldAria", () => {
    expect(buildFieldAria("time", undefined, "Hora local", "tz-note")).toEqual({
      "aria-invalid": undefined,
      "aria-describedby": "time-hint tz-note",
    });
    expect(
      buildFieldAria("time", "Hora obrigatória", undefined, "tz-note"),
    ).toEqual({
      "aria-invalid": true,
      "aria-describedby": "time-error tz-note",
    });
  });

  it("renders shadcn Alert in ArenaFormAlert only when message is non-empty", () => {
    expect(
      renderToStaticMarkup(createElement(ArenaFormAlert, { message: "" })),
    ).toBe("");
    const html = renderToStaticMarkup(
      createElement(ArenaFormAlert, { message: "Verifica os campos" }),
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("Verifica os campos");
  });

  it("renders ArenaFormActions with busy state when submitting", () => {
    const html = renderToStaticMarkup(
      createElement(ArenaFormActions, {
        cancelLabel: "Cancelar",
        submitLabel: "Marcar jogo",
        submittingLabel: "A marcar...",
        isSubmitting: true,
        onCancel: () => {},
      }),
    );

    expect(html).toContain("Cancelar");
    expect(html).toContain("A marcar...");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("disabled");
  });
});
