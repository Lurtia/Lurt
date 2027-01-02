// Lets every optional property of the published types take `undefined`, as
// those of React and Base UI do. Without it an app with
// `exactOptionalPropertyTypes` cannot hand on a value it may not have, such as
// `loading={props.loading}`. Done on what `pnpm build` put in dist/, so that no
// declaration in src/ can be forgotten.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const takesUndefined = (type) =>
  type.kind === ts.SyntaxKind.UndefinedKeyword ||
  type.kind === ts.SyntaxKind.AnyKeyword ||
  type.kind === ts.SyntaxKind.UnknownKeyword ||
  (ts.isUnionTypeNode(type) && type.types.some(takesUndefined));

/** `declarations`, the text of a `.d.ts` file, with `| undefined` where it lacks. */
export function widenOptional(declarations) {
  const source = ts.createSourceFile('types.d.ts', declarations, ts.ScriptTarget.Latest, true);
  const inserts = [];
  const visit = (node) => {
    if (ts.isPropertySignature(node) && node.questionToken && node.type) {
      const { type } = node;
      if (!takesUndefined(type)) {
        // `() => void | undefined` would be a function that returns either.
        const wrap = ts.isFunctionOrConstructorTypeNode(type) || ts.isConditionalTypeNode(type);
        if (wrap) inserts.push([type.getStart(), '(']);
        inserts.push([type.end, wrap ? ') | undefined' : ' | undefined']);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  // From the end, so that the places still to come stay where they were.
  return inserts
    .sort(([a], [b]) => b - a)
    .reduce((text, [at, added]) => text.slice(0, at) + added + text.slice(at), declarations);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  for (const file of readdirSync(dist, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.d.ts')) continue;
    const path = join(dist, file);
    writeFileSync(path, widenOptional(readFileSync(path, 'utf8')));
  }
}
