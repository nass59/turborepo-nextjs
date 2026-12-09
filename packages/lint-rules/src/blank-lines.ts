import type { RuleTester } from "oxlint/plugins-dev";

// Code reads like a book: a blank line goes before every return, if, loop, switch and try,
// and after every statement that ends in a block. Same behaviour as @stylistic's
// padding-line-between-statements with those two "always" settings, without its eslint
// peer dependency.

type Rule = Parameters<RuleTester["run"]>[1];
type AstNode = { type: string; range: [number, number] } & Record<string, unknown>;

const NEEDS_BLANK_LINE_BEFORE = new Set([
	"ReturnStatement",
	"IfStatement",
	"ForStatement",
	"ForInStatement",
	"ForOfStatement",
	"WhileStatement",
	"DoWhileStatement",
	"SwitchStatement",
	"TryStatement",
]);

const BLOCKS = new Set(["BlockStatement", "SwitchStatement"]);

function isNode(value: unknown): value is AstNode {
	return typeof value === "object" && value !== null && "type" in value && "range" in value;
}

function childNodes(node: AstNode): AstNode[] {
	const children: AstNode[] = [];

	for (const [key, value] of Object.entries(node)) {
		if (key === "parent") {
			continue;
		}

		const candidates = Array.isArray(value) ? value : [value];
		children.push(...candidates.filter(isNode));
	}

	return children;
}

// Walks down only the children that end where the statement ends, so it is O(depth), not O(size).
function endsInBlock(node: AstNode, end: number): boolean {
	if (BLOCKS.has(node.type) && node.range[1] === end) {
		return true;
	}

	return childNodes(node).some((child) => child.range[1] === end && endsInBlock(child, end));
}

function isBlockLike(statement: AstNode, text: string): boolean {
	const body = statement.body;

	if (statement.type === "DoWhileStatement" && isNode(body) && body.type === "BlockStatement") {
		return true;
	}

	const expression = statement.expression;

	if (statement.type === "ExpressionStatement" && isNode(expression)) {
		const callee = expression.callee;
		const isIife =
			expression.type === "CallExpression" &&
			isNode(callee) &&
			(callee.type === "FunctionExpression" || callee.type === "ArrowFunctionExpression");

		if (isIife) {
			return true;
		}
	}

	let end = statement.range[1];

	if (text[end - 1] === ";") {
		end -= 1;
	}

	return endsInBlock(statement, end);
}

const rule: Rule = {
	meta: {
		type: "layout",
		fixable: "whitespace",
		messages: { missing: "Leave a blank line before this statement." },
	},
	create(context) {
		const text = context.sourceCode.text;

		function check(statements: unknown) {
			if (!Array.isArray(statements)) {
				return;
			}

			// O(n) in statements, plus O(depth) per block-like check.
			for (let index = 1; index < statements.length; index++) {
				const previous = statements[index - 1] as AstNode;
				const next = statements[index] as AstNode;
				const needsBlankLine =
					NEEDS_BLANK_LINE_BEFORE.has(next.type) || isBlockLike(previous, text);
				const gap = text.slice(previous.range[1], next.range[0]);

				if (!needsBlankLine || /\n[ \t]*\n/.test(gap)) {
					continue;
				}

				// Insert at the end of the previous statement's line, after any trailing comment.
				const lineEnd = gap.indexOf("\n");
				const at = previous.range[1] + (lineEnd === -1 ? 0 : lineEnd);

				context.report({
					node: next as never,
					messageId: "missing",
					fix: (fixer) => fixer.insertTextAfterRange([at, at], lineEnd === -1 ? "\n\n" : "\n"),
				});
			}
		}

		return {
			Program: (node) => check(node.body),
			BlockStatement: (node) => check(node.body),
			StaticBlock: (node) => check(node.body),
			SwitchCase: (node) => check(node.consequent),
			TSModuleBlock: (node) => check(node.body),
		};
	},
};

const plugin: { meta: { name: string }; rules: { "blank-lines": Rule } } = {
	meta: { name: "readable" },
	rules: { "blank-lines": rule },
};

export default plugin;
