import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vite-plus/test";
import plugin from "./blank-lines.ts";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("blank-lines", plugin.rules["blank-lines"], {
	valid: [
		"const a = 1;\n\nreturn a;",
		"function f() {\n\tconst a = 1;\n\n\treturn a;\n}",
		"function f() {\n\treturn 1;\n}",
		"const a = 1;\nconst b = 2;",
		"const a = 1;\n// why\n\nif (a) {\n}",
		"const a = 1;\n\n// why\nif (a) {\n}",
		"const o = {\n\ta: 1,\n};\nconst b = 2;",
		"class A {}\nconst b = 2;",
		"switch (a) {\n\tcase 1:\n\t\tfoo();\n\n\t\treturn;\n}",
	],
	invalid: [
		{
			code: "function f() {\n\tconst a = 1;\n\treturn a;\n}",
			output: "function f() {\n\tconst a = 1;\n\n\treturn a;\n}",
			errors: 1,
		},
		{
			code: "const a = 1;\nif (a) {\n}",
			output: "const a = 1;\n\nif (a) {\n}",
			errors: 1,
		},
		{
			code: "for (const x of y) {\n}\nconst b = 2;",
			output: "for (const x of y) {\n}\n\nconst b = 2;",
			errors: 1,
		},
		{
			code: "const f = () => {\n\treturn 1;\n};\nconst b = 2;",
			output: "const f = () => {\n\treturn 1;\n};\n\nconst b = 2;",
			errors: 1,
		},
		{
			code: "foo(); // note\nreturn;",
			output: "foo(); // note\n\nreturn;",
			errors: 1,
		},
		{
			code: "const a = 1; return a;",
			output: "const a = 1;\n\n return a;",
			errors: 1,
		},
		{
			code: "do {\n} while (a);\nconst b = 2;",
			output: "do {\n} while (a);\n\nconst b = 2;",
			errors: 1,
		},
		{
			code: "switch (a) {\n\tcase 1:\n\t\tfoo();\n\t\treturn;\n}",
			output: "switch (a) {\n\tcase 1:\n\t\tfoo();\n\n\t\treturn;\n}",
			errors: 1,
		},
	],
});
