import type { SchemaChange } from "./types";

type PrimitiveType = "string" | "number" | "boolean";

type TypeNode =
  | { kind: "null" }
  | { kind: "primitive"; type: PrimitiveType }
  | { kind: "array"; element: TypeNode | null }
  | { kind: "object"; fields: Record<string, TypeNode> }
  | { kind: "union"; variants: TypeNode[] };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nodeKey(node: TypeNode): string {
  switch (node.kind) {
    case "null":
      return "null";
    case "primitive":
      return node.type;
    case "array":
      return node.element ? `array<${nodeKey(node.element)}>` : "array<empty>";
    case "object":
      return "object";
    case "union":
      return node.variants.map(nodeKey).sort().join(" | ");
  }
}

function formatType(node: TypeNode): string {
  switch (node.kind) {
    case "null":
      return "null";
    case "primitive":
      return node.type;
    case "array":
      return node.element ? `array<${formatType(node.element)}>` : "array<empty>";
    case "object":
      return "object";
    case "union": {
      const unique = Array.from(new Set(node.variants.map(formatType)));
      return unique.join(" | ");
    }
  }
}

function mergeNodes(a: TypeNode, b: TypeNode): TypeNode {
  if (nodeKey(a) === nodeKey(b)) {
    if (a.kind === "object" && b.kind === "object") {
      return mergeObjects(a.fields, b.fields);
    }
    return a;
  }

  if (a.kind === "object" && b.kind === "object") {
    return mergeObjects(a.fields, b.fields);
  }

  if (a.kind === "array" && b.kind === "array") {
    if (!a.element) return b;
    if (!b.element) return a;
    return { kind: "array", element: mergeNodes(a.element, b.element) };
  }

  const flatVariants: TypeNode[] = [];
  const pushUnique = (n: TypeNode) => {
    if (n.kind === "union") {
      for (const v of n.variants) pushUnique(v);
      return;
    }
    const existingIdx = flatVariants.findIndex(
      (v) =>
        (v.kind === "object" && n.kind === "object") ||
        (v.kind === "array" && n.kind === "array") ||
        nodeKey(v) === nodeKey(n),
    );
    if (existingIdx === -1) {
      flatVariants.push(n);
    } else if (
      flatVariants[existingIdx].kind === "object" &&
      n.kind === "object"
    ) {
      flatVariants[existingIdx] = mergeNodes(flatVariants[existingIdx], n);
    } else if (
      flatVariants[existingIdx].kind === "array" &&
      n.kind === "array"
    ) {
      flatVariants[existingIdx] = mergeNodes(flatVariants[existingIdx], n);
    }
  };

  pushUnique(a);
  pushUnique(b);

  if (flatVariants.length === 1) {
    return flatVariants[0];
  }
  return { kind: "union", variants: flatVariants };
}

function mergeObjects(
  aFields: Record<string, TypeNode>,
  bFields: Record<string, TypeNode>,
): TypeNode {
  const allKeys = new Set([...Object.keys(aFields), ...Object.keys(bFields)]);
  const merged: Record<string, TypeNode> = {};

  for (const key of allKeys) {
    const inA = key in aFields;
    const inB = key in bFields;
    if (inA && inB) {
      merged[key] = mergeNodes(aFields[key], bFields[key]);
    } else if (inA) {
      merged[key] = mergeNodes(aFields[key], { kind: "null" });
    } else {
      merged[key] = mergeNodes(bFields[key], { kind: "null" });
    }
  }

  return { kind: "object", fields: merged };
}

export function inferTypeTree(value: unknown): TypeNode {
  if (value === null || value === undefined) {
    return { kind: "null" };
  }
  if (typeof value === "string") {
    return { kind: "primitive", type: "string" };
  }
  if (typeof value === "number") {
    return { kind: "primitive", type: "number" };
  }
  if (typeof value === "boolean") {
    return { kind: "primitive", type: "boolean" };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { kind: "array", element: null };
    }
    let merged = inferTypeTree(value[0]);
    for (let i = 1; i < value.length; i++) {
      merged = mergeNodes(merged, inferTypeTree(value[i]));
    }
    return { kind: "array", element: merged };
  }
  if (isPlainObject(value)) {
    const fields: Record<string, TypeNode> = {};
    for (const [k, v] of Object.entries(value)) {
      fields[k] = inferTypeTree(v);
    }
    return { kind: "object", fields };
  }
  return { kind: "primitive", type: "string" };
}

function includesNull(node: TypeNode): boolean {
  if (node.kind === "null") return true;
  if (node.kind === "union") {
    return node.variants.some((v) => v.kind === "null");
  }
  return false;
}

function nonNullTypes(node: TypeNode): string[] {
  if (node.kind === "null") return [];
  if (node.kind === "union") {
    return node.variants.flatMap(nonNullTypes);
  }
  return [formatType(node)];
}

function diffNodes(
  path: string,
  base: TypeNode,
  candidate: TypeNode,
  changes: SchemaChange[],
): void {
  const baseFmt = formatType(base);
  const candFmt = formatType(candidate);

  if (baseFmt === candFmt && base.kind !== "object" && base.kind !== "array") {
    return;
  }

  // Both are objects: recurse on keys
  if (base.kind === "object" && candidate.kind === "object") {
    const allKeys = Array.from(
      new Set([...Object.keys(base.fields), ...Object.keys(candidate.fields)]),
    );

    for (const key of allKeys) {
      const childPath = path ? `${path}.${key}` : key;
      const inBase = key in base.fields;
      const inCand = key in candidate.fields;

      if (inBase && !inCand) {
        changes.push({
          severity: "breaking",
          path: childPath,
          baseType: formatType(base.fields[key]),
          candidateType: "missing",
          reason:
            "Field removed in Candidate; consumers reading this property will receive undefined.",
        });
      } else if (!inBase && inCand) {
        changes.push({
          severity: "safe",
          path: childPath,
          baseType: "missing",
          candidateType: formatType(candidate.fields[key]),
          reason: "New field added in Candidate (additive change).",
        });
      } else {
        diffNodes(childPath, base.fields[key], candidate.fields[key], changes);
      }
    }
    return;
  }

  // Both are arrays
  if (base.kind === "array" && candidate.kind === "array") {
    const elemPath = path ? `${path}[]` : "[]";
    if (base.element && !candidate.element) {
      changes.push({
        severity: "warning",
        path: path || "[]",
        baseType: baseFmt,
        candidateType: candFmt,
        reason:
          "Array is empty in Candidate; element contract could not be verified.",
      });
      return;
    }
    if (!base.element && candidate.element) {
      changes.push({
        severity: "safe",
        path: path || "[]",
        baseType: baseFmt,
        candidateType: candFmt,
        reason: "Empty Base array now contains typed elements in Candidate.",
      });
      return;
    }
    if (base.element && candidate.element) {
      diffNodes(elemPath, base.element, candidate.element, changes);
    }
    return;
  }

  // Non-null became strictly null
  if (base.kind !== "null" && !includesNull(base) && candidate.kind === "null") {
    changes.push({
      severity: "breaking",
      path: path || "$",
      baseType: baseFmt,
      candidateType: "null",
      reason: `Non-null ${baseFmt} became null; strict consumers will throw null-reference errors.`,
    });
    return;
  }

  // Null became non-null (narrowing / populated)
  if (base.kind === "null" && candidate.kind !== "null") {
    changes.push({
      severity: "safe",
      path: path || "$",
      baseType: "null",
      candidateType: candFmt,
      reason: `Previously null field now returns ${candFmt}.`,
    });
    return;
  }

  // Array <-> Object structural switch
  if (
    (base.kind === "array" && candidate.kind === "object") ||
    (base.kind === "object" && candidate.kind === "array")
  ) {
    changes.push({
      severity: "breaking",
      path: path || "$",
      baseType: baseFmt,
      candidateType: candFmt,
      reason: `Structural type switched from ${base.kind} to ${candidate.kind}; iteration and property access will fail.`,
    });
    return;
  }

  // Nullability widened (e.g., string -> string | null)
  const baseNonNull = nonNullTypes(base).sort().join("|");
  const candNonNull = nonNullTypes(candidate).sort().join("|");
  if (!includesNull(base) && includesNull(candidate) && baseNonNull === candNonNull) {
    changes.push({
      severity: "warning",
      path: path || "$",
      baseType: baseFmt,
      candidateType: candFmt,
      reason: `Nullability widened from ${baseFmt} to ${candFmt}; callers must handle null values.`,
    });
    return;
  }

  // Primitive or general type mismatch
  if (baseFmt !== candFmt) {
    changes.push({
      severity: "breaking",
      path: path || "$",
      baseType: baseFmt,
      candidateType: candFmt,
      reason: `Type changed from ${baseFmt} to ${candFmt}; strict parsers and arithmetic will fail.`,
    });
  }
}

export function diffSchemas(
  baseBody: unknown,
  candidateBody: unknown,
): SchemaChange[] {
  if (baseBody === null || baseBody === undefined) return [];
  if (candidateBody === null || candidateBody === undefined) return [];

  const baseTree = inferTypeTree(baseBody);
  const candidateTree = inferTypeTree(candidateBody);
  const changes: SchemaChange[] = [];

  diffNodes("", baseTree, candidateTree, changes);

  const severityOrder: Record<SchemaChange["severity"], number> = {
    breaking: 0,
    warning: 1,
    safe: 2,
  };

  return changes.sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity],
  );
}
