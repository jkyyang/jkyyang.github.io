import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["src/data/{education,experience}.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "Property[key.name='city'] > Literal:not([value=/^[^,]+, [^,]{3,}$/])", message: 'Write a place as "City, Province", with no country and no short form. (DESIGN.md)' },
      ],
    },
  },
  {
    files: ["src/**/*.tsx"],
    rules: {
      // DESIGN.md, for class names. stylelint.config.mjs does the same for the CSS files.
      "no-restricted-syntax": [
        "error",
        ...[
          ["(^|[\\s:])-?([pm][trblxyse]?|gap(-[xy])?|space-[xy])-(\\d*\\.5|\\[)", "Spacing is in steps of 4px: use a whole step such as p-3."],
          ["(^|[\\s:])(shadow|drop-shadow|bg-gradient|rounded-full|underline)(-|\\s|$)", "No shadows, gradients, pills or underlines."],
          ["(^|[\\s:])(bg|text|border)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|blue|indigo|violet|purple|fuchsia|pink|rose)-", "Use the site's colours: sky, land, ink, muted, rule, white."],
          ["(^|[\\s:])text-(xs|\\[(\\d|1[0-3])px\\])(\\s|$)", "Text is 14px or larger."],
        ].flatMap(([pattern, message]) => [
          { selector: `JSXAttribute[name.name='className'] Literal[value=/${pattern}/]`, message: `${message} (DESIGN.md)` },
          { selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=/${pattern}/]`, message: `${message} (DESIGN.md)` },
        ]),
      ],
    },
  },
];

export default eslintConfig;
