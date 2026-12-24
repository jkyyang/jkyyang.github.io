// The parts of DESIGN.md a machine can check.
const palette = ["fff", "0f5bd0", "2b7a52", "0e1a30", "c3d6f3", "c6ddd1", "4d586b", "5d687b", "d5dae3", "e4eff8", "a9b6cc", "8f9db5", "2a3a57", "1a2a48", "7db0ff", "5fc493", "274778", "245443", "0b1f4b", "1f5f40"];
const offPalette = new RegExp(`#(?!(?:${palette.join("|")})\\b)[0-9a-f]{3,8}\\b`, "i");
/** Pixels that aren't a multiple of 4. Negative ones are left alone: they centre things on a line. */
const offGrid = /(?<![\d.-])(?!(?:\d*[02468][048]|\d*[13579][26]|[048])px)\d*\.?\d+px/;

export default {
  rules: {
    "declaration-property-value-disallowed-list": [
      { "/./": [offPalette, /gradient\(/], "/^(padding|margin|gap|row-gap|column-gap)/": [offGrid], "text-decoration": [/underline/] },
      { message: (property, value) => `"${property}: ${value}" breaks DESIGN.md: spacing in steps of 4px, palette colours, no gradients or underlines` },
    ],
    "declaration-property-unit-allowed-list": { "line-height": [] },
    "property-disallowed-list": [["box-shadow", "text-shadow"], { message: "No shadows: DESIGN.md" }],
    "block-no-empty": true,
    "color-no-invalid-hex": true,
    "declaration-block-no-duplicate-properties": true,
    "declaration-block-no-shorthand-property-overrides": true,
    "no-duplicate-selectors": true,
    "property-no-unknown": true,
    "selector-pseudo-class-no-unknown": [true, { ignorePseudoClasses: ["global"] }],
    "unit-no-unknown": true,
  },
};
