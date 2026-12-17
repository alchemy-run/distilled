declare const unrecognized: unique symbol;

export type ExtensionTag = `_${string}`;
export type UnrecognizedTag = `${string & { readonly [unrecognized]: never }}`;
export type OpenTag = ExtensionTag | UnrecognizedTag;
