/**
 * AWS restXml Protocol Implementation
 *
 * https://smithy.io/2.0/aws/protocols/aws-restxml-protocol.html
 */

import { fromBase64, toBase64 } from "@distilled.cloud/core/base64";
import * as Effect from "effect/Effect";
import type * as S from "effect/Schema";
import type * as AST from "effect/SchemaAST";
import type { Operation } from "../client/operation.ts";
import {
  ErrorDocument,
  serializeError,
  Unreadable,
  type ProtocolImpl,
  type ProtocolHandler,
  type TextResponse,
} from "../client/protocol.ts";
import type { Request } from "../client/request.ts";
import type { Response } from "../client/response.ts";
import { ParseError } from "../errors.ts";
import type { PayloadParser } from "../eventstream/parser.ts";
import {
  getAnnotationUnwrap,
  getEventSchema,
  getHttpHeader,
  getHttpPrefixHeaders,
  getMediaType,
  getMemberAnnotation,
  getOwnAnnotation,
  getPropAnnotations,
  getTimestampFormatFromAST,
  getXmlNameProp,
  hasHttpPayload,
  hasS3UnwrappedXmlOutput,
  hasXmlAttribute,
  hasXmlFlattened,
  isOutputEventStream,
  isStreamingType,
  type StreamingInputBody,
  eventStreamWith,
  xmlNamespacePrefixSymbol,
  xmlNamespaceSymbol,
  xmlNameSymbol,
} from "../traits.ts";
import {
  getArrayElementAST,
  getEncodedPropertySignatures,
  getIdentifier,
  getMapKeyValueAST,
  getXmlNameFromAST,
  getXmlNamespace,
  isArrayAST,
  isBooleanAST,
  isMapAST,
  isNumberAST,
  isStringAST,
  unwrapUnion,
} from "../util/ast.ts";
import { errorBody, inputEncoderSync } from "../util/codec.ts";
import { sanitizeErrorCode } from "../util/error.ts";
import { headerReader, notBase64, requestIdFromHeaders } from "../util/headers.ts";
import { extractStaticQueryParams } from "../util/query-params.ts";
import { applyHttpTrait, bindInputToRequest, checkLabels } from "../util/serialize-input.ts";
import {
  convertStreamingInput,
  readableToEffectStream,
  readStreamAsBytes,
  readStreamAsText,
  type StreamBody,
} from "../util/stream.ts";
import { formatTimestamp } from "../util/timestamp.ts";
import {
  elementText,
  escapeXml,
  parseXml,
  parseXmlOrThrow,
  readXml,
  readXmlMap,
  unwrapArrayValue,
} from "../util/xml.ts";

// =============================================================================
// Protocol Export
// =============================================================================

export const restXmlProtocol: ProtocolImpl = (operation: Operation): ProtocolHandler => {
  const inputSchema = operation.input;
  const outputSchema = operation.output;
  const inputAst = inputSchema.ast;
  const outputAst = outputSchema.ast;

  // Pre-compute encoder (done once at init)
  const encodeInput = inputEncoderSync(inputAst as any);
  const outputXmlName = getXmlNameFromAST(outputAst) ?? getIdentifier(outputAst);

  // Pre-compute s3UnwrappedXmlOutput handling (done once at init)
  const isUnwrappedOutput = hasS3UnwrappedXmlOutput(outputAst);
  const outputProps = getEncodedPropertySignatures(outputAst);
  const unwrappedPropName = isUnwrappedOutput
    ? outputProps.find((prop) => memberXmlName(prop) === outputXmlName)?.name
    : undefined;

  // Pre-compute httpPayload property info for serialization (done once at init)
  const inputProps = getEncodedPropertySignatures(inputAst);
  const payloadProp = inputProps.find((prop) => hasHttpPayload(prop));
  const payloadXmlName = payloadProp
    ? (getXmlNameProp(payloadProp) ??
      getXmlNameFromAST(payloadProp.type) ??
      getIdentifier(payloadProp.type))
    : undefined;
  const payloadIsStreaming = payloadProp ? isStreamingType(payloadProp.type) : false;
  // A non-streaming blob payload (T.Blob): the body's raw bytes.
  const payloadIsBlob = payloadProp ? getIdentifier(payloadProp.type) === "Blob" : false;
  const payloadMediaType = payloadProp ? getMediaType(payloadProp) : undefined;
  // A document root carries its shape's namespace, or the service's.
  const inputXmlNamespace = rootNs(inputAst);
  const payloadXmlNamespace = payloadProp
    ? rootNs(payloadProp.type) || inputXmlNamespace
    : inputXmlNamespace;

  // Pre-classify output properties by their HTTP binding (done once at init)
  // This avoids repeated trait lookups during deserialization
  type HeaderProp = {
    name: string;
    header: string;
    headerLower: string;
    /** The header's wire value: lists split, numbers and booleans parsed. */
    read: (value: string) => unknown;
  };
  type PrefixHeaderProp = { name: string; prefix: string };
  type PayloadProp = {
    name: string;
    type: AST.AST;
    isStreaming: boolean;
    isEventStream: boolean;
    eventSchema?: S.Schema<unknown>;
    isRawString: boolean;
    /** A non-streaming blob (T.Blob): the raw body bytes, base64 on the wire side. */
    isBlob: boolean;
    xmlName?: string;
  };

  const headerProps: HeaderProp[] = [];
  const prefixHeaderProps: PrefixHeaderProp[] = [];
  let outputPayloadProp: PayloadProp | undefined;
  let responseCodePropName: string | undefined;
  // Whether a member is read from the body's root element.
  let hasBodyMembers = false;

  for (const prop of outputProps) {
    const name = String(prop.name);
    const header = getHttpHeader(prop);
    const prefixHeader = getHttpPrefixHeaders(prop);
    const annotations = getPropAnnotations(prop);

    if (annotations.responseCode) {
      // Property bound to HTTP response status code
      responseCodePropName = name;
    } else if (header) {
      headerProps.push({
        name,
        header,
        headerLower: header.toLowerCase(),
        read: headerReader(prop.type, getMediaType(prop)),
      });
    } else if (prefixHeader !== undefined) {
      // An empty prefix binds every response header.
      prefixHeaderProps.push({ name, prefix: prefixHeader.toLowerCase() });
    } else if (hasHttpPayload(prop)) {
      const unwrapped = unwrapUnion(prop.type);
      const isEventStream = isOutputEventStream(prop.type);
      outputPayloadProp = {
        name,
        type: prop.type,
        isStreaming: isStreamingType(prop.type),
        isEventStream,
        eventSchema: isEventStream ? getEventSchema(prop.type) : undefined,
        isRawString: unwrapped._tag === "Union" || unwrapped._tag === "String",
        isBlob: getIdentifier(prop.type) === "Blob",
        // Use property name as fallback when type annotations aren't preserved
        // (e.g., when using Schema.pipe to add HttpPayload annotation)
        xmlName: getXmlNameFromAST(prop.type) ?? getIdentifier(prop.type) ?? name,
      };
    } else {
      hasBodyMembers = true;
    }
  }

  const serialize = (input: unknown) =>
    Effect.flatMap(
      Effect.try({
        // Encode the input via schema - handles all transformations
        try: () => encodeInput(input) as Record<string, unknown>,
        catch: serializeError,
      }),
      (encoded) => {
        const built = Effect.try({
          try: (): Request => {
            const request: Request = {
              method: "POST",
              path: "/",
              query: {},
              headers: {},
            };

            applyHttpTrait(inputAst, request);
            const { payloadValue, payloadAst, bodyMembers, hasBodyMembers } = bindInputToRequest(
              inputAst,
              encoded,
              request,
            );
            extractStaticQueryParams(request);

            // Serialize body
            if (payloadValue !== undefined && payloadAst !== undefined) {
              if (payloadIsStreaming) {
                request.body = convertStreamingInput(payloadValue as StreamingInputBody);
                // A blob payload's @mediaType is its Content-Type, unless a header member set one.
                if (
                  payloadMediaType !== undefined &&
                  request.headers["Content-Type"] === undefined
                ) {
                  request.headers["Content-Type"] = payloadMediaType;
                }
              } else if (payloadIsBlob) {
                // The encoder made the bytes base64; the body is the bytes.
                request.body = fromBase64(payloadValue as string);
                if (request.headers["Content-Type"] === undefined) {
                  request.headers["Content-Type"] = payloadMediaType ?? "application/octet-stream";
                }
              } else if (typeof payloadValue === "string") {
                request.body = payloadValue;
              } else {
                request.headers["Content-Type"] = "application/xml";
                request.body = serializeValue(
                  payloadAst,
                  payloadValue,
                  payloadXmlName,
                  payloadXmlNamespace,
                );
              }
            } else if (hasBodyMembers) {
              request.headers["Content-Type"] = "application/xml";
              const tagName = getXmlNameFromAST(inputAst) ?? getIdentifier(inputAst);
              request.body = serializeObject(inputAst, bodyMembers, tagName, inputXmlNamespace);
            }

            return request;
          },
          catch: serializeError,
        });
        const checked = checkLabels(inputAst, encoded);
        return checked === undefined ? built : Effect.andThen(checked, built);
      },
    );

  /**
   * The members bound to the status code and headers, or {@link Unreadable}
   * with them as read when a `@mediaType` header is not base64.
   */
  const bindResponse = (response: Response): Record<string, unknown> | Unreadable => {
    const result: Record<string, unknown> = {};
    let notBase64Header: string | undefined;

    // Extract HTTP response status code if bound to a property
    if (responseCodePropName) {
      result[responseCodePropName] = response.status;
    }

    // Extract header-bound properties using pre-computed metadata
    for (const hp of headerProps) {
      const v = response.headers[hp.headerLower] ?? response.headers[hp.header];
      if (v !== undefined) {
        const read = hp.read(v);
        if (read === notBase64) notBase64Header ??= hp.header;
        result[hp.name] = read === notBase64 ? v : read;
      }
    }

    // Extract prefix header properties; no matching header is an empty map
    for (const php of prefixHeaderProps) {
      const prefixed: Record<string, string> = {};
      for (const [k, v] of Object.entries(response.headers)) {
        if (k.toLowerCase().startsWith(php.prefix)) {
          prefixed[k.slice(php.prefix.length)] = v;
        }
      }
      result[php.name] = prefixed;
    }
    return notBase64Header === undefined
      ? result
      : new Unreadable(
          new ParseError({
            message: `Response header ${notBase64Header} is not base64, as its @mediaType requires`,
          }),
          result,
        );
  };

  return {
    serialize,
    deserializeText,

    deserializeStream: (response) => {
      // Streaming and blob output payloads; everything else is read as text.
      if (!outputPayloadProp?.isStreaming && !outputPayloadProp?.isBlob) return undefined;
      const result = bindResponse(response);
      if (result instanceof Unreadable) return Effect.succeed(result);
      if (!outputPayloadProp.isStreaming) {
        // A blob payload is the body's bytes, base64 for the schema decoder.
        return Effect.map(readStreamAsBytes(response.body), (bytes) => {
          if (bytes.byteLength > 0) result[outputPayloadProp.name] = toBase64(bytes);
          return result;
        });
      }
      if (outputPayloadProp.isEventStream && response.body) {
        // Parse event stream with XML payload parser
        const xmlPayloadParser: PayloadParser = (payload: Uint8Array) => {
          const text = new TextDecoder().decode(payload);
          if (!text) return {};
          try {
            // oxlint-disable-next-line distilled/or-throw -- a plain try: Effect.try would add an Effect step to every event of a stream
            return parseXmlOrThrow(text);
          } catch {
            // Not XML: the event carries the text as is.
            return { payload: text };
          }
        };
        result[outputPayloadProp.name] = eventStreamWith(outputPayloadProp.eventSchema, (codec) =>
          codec.parseEventStreamToUnion(
            response.body as StreamBody,
            xmlPayloadParser,
            outputPayloadProp.eventSchema,
          ),
        );
      } else {
        // Raw streaming output (blob)
        result[outputPayloadProp.name] = readableToEffectStream(response.body);
      }
      return Effect.succeed(result);
    },

    deserializeError: Effect.fnUntraced(
      function* (response: Response) {
        // Read body as text
        const bodyText = yield* readStreamAsText(response.body);
        const serverFailure = response.status >= 500 && response.status < 600;
        const requestId = requestIdFromHeaders(response.headers);
        const withRequestId = (data: Record<string, unknown>): Record<string, unknown> => {
          if (
            requestId !== undefined &&
            data.RequestId === undefined &&
            data.RequestID === undefined &&
            data.requestId === undefined
          ) {
            data.RequestId = requestId;
          }
          return data;
        };

        if (!bodyText) {
          // S3 HEAD requests and some other operations return empty body on error
          // Derive error code from HTTP status code
          const statusCodeMap: Record<number, string> = {
            400: "BadRequest",
            403: "AccessDenied",
            404: "NotFound",
            405: "MethodNotAllowed",
            409: "Conflict",
            412: "PreconditionFailed",
            416: "InvalidRange",
            500: "InternalError",
            503: "ServiceUnavailable",
          };
          const errorCode =
            statusCodeMap[response.status] ??
            (serverFailure ? "InternalError" : `HttpError${response.status}`);
          return { errorCode, data: withRequestId({}) };
        }

        // Check if this is an HTML error response (e.g., S3 503 Slow Down)
        // Format: <html>...<li>Code: SlowDown</li><li>Message: ...</li>...</html>
        if (bodyText.trimStart().toLowerCase().startsWith("<html")) {
          if (bodyText.length > MAX_HTML_ERROR_LENGTH) {
            return yield* new ParseError({
              message: `HTML error response of ${bodyText.length} characters is over the ${MAX_HTML_ERROR_LENGTH}-character limit: ${errorBody(operation, bodyText)}`,
            });
          }
          const htmlError = parseHtmlError(bodyText);
          if (htmlError) {
            return { errorCode: htmlError.errorCode, data: withRequestId(htmlError.data) };
          }
          // HTML response without parseable error - don't try XML parsing
          return yield* new ParseError({
            message: `Could not parse HTML error response: ${errorBody(operation, bodyText)}`,
          });
        }

        // Parse XML body
        const parsed = yield* parseXml(bodyText);

        // restXml error structure:
        // Default: <ErrorResponse><Error><Code>...</Code><Message>...</Message>...</Error><RequestId>...</RequestId></ErrorResponse>
        // With noErrorWrapping: <Error><Code>...</Code><Message>...</Message>...</Error>
        // Note: noErrorWrapping is a protocol trait, but we handle both formats for flexibility
        let errorContent: Record<string, unknown> | undefined;
        let envelopeRequestId: string | undefined;

        // Try wrapped format first: <ErrorResponse><Error>...</Error></ErrorResponse>
        if (parsed.ErrorResponse && typeof parsed.ErrorResponse === "object") {
          const errorResponse = parsed.ErrorResponse as Record<string, unknown>;
          if (errorResponse.Error && typeof errorResponse.Error === "object") {
            errorContent = errorResponse.Error as Record<string, unknown>;
          }
          if (typeof errorResponse.RequestId === "string" && errorResponse.RequestId !== "") {
            envelopeRequestId = errorResponse.RequestId;
          } else if (
            typeof errorResponse.RequestID === "string" &&
            errorResponse.RequestID !== ""
          ) {
            envelopeRequestId = errorResponse.RequestID;
          }
        }

        // Try unwrapped format: <Error>...</Error>
        if (!errorContent && parsed.Error && typeof parsed.Error === "object") {
          errorContent = parsed.Error as Record<string, unknown>;
        }

        if (!errorContent) {
          return yield* new ParseError({
            message: `Could not find Error element in XML response: ${errorBody(operation, bodyText)}`,
          });
        }

        // Extract error code from <Code> element
        const rawErrorCode = errorContent.Code;
        if (typeof rawErrorCode !== "string") {
          return yield* new ParseError({
            message: `No Code element found in error response: ${errorBody(operation, bodyText)}`,
          });
        }

        const errorCode = sanitizeErrorCode(rawErrorCode);

        // Extract remaining data (remove Code, keep Message, Type, RequestId, etc.)
        const { Code: _Code, ...data } = errorContent;
        if (
          envelopeRequestId !== undefined &&
          data.RequestId === undefined &&
          data.RequestID === undefined &&
          data.requestId === undefined
        ) {
          data.RequestId = envelopeRequestId;
        }

        return { errorCode, data: withRequestId(data) };
      },
      (effect, response) =>
        effect.pipe(
          Effect.catchTag("ParseError", (error) => {
            if (response.status < 500 || response.status >= 600) {
              return Effect.fail(error);
            }
            // makeResponseParser converts this descriptor into a typed failure.
            const requestId = requestIdFromHeaders(response.headers);
            return Effect.succeed({
              errorCode: "InternalError",
              data: requestId === undefined ? {} : { RequestId: requestId },
            });
          }),
        ),
    ),
  };

  function deserializeText(response: TextResponse): unknown {
    const result = bindResponse(response);
    if (result instanceof Unreadable) return result;
    const bodyText = response.body;

    // Handle httpPayload property
    if (outputPayloadProp && bodyText) {
      if (outputPayloadProp.isRawString) {
        result[outputPayloadProp.name] = bodyText;
      } else {
        const parsed = readXml(bodyText);
        // Lenient mode returns the body as read.
        if (parsed instanceof Unreadable) return parsed;
        if (isErrorDocument(parsed, outputPayloadProp.xmlName)) return new ErrorDocument(bodyText);
        // The payload is the document's root element, whatever its name.
        const root = outputPayloadProp.xmlName ? parsed[outputPayloadProp.xmlName] : undefined;
        result[outputPayloadProp.name] = deserializeValue(
          outputPayloadProp.type,
          root ?? Object.values(parsed)[0] ?? parsed,
        );
      }
    }

    // Parse body XML for non-payload properties
    if (bodyText && !outputPayloadProp) {
      const parsed = readXml(bodyText);
      // Lenient mode returns the body as read.
      if (parsed instanceof Unreadable) return parsed;
      if (isErrorDocument(parsed, outputXmlName)) return new ErrorDocument(bodyText);
      const rawContent = outputXmlName ? parsed[outputXmlName] : parsed;
      if (rawContent === undefined && hasBodyMembers) {
        // Another document, such as a proxy's HTML page: none of its members
        // are this output's. The message names no content, which can be secret.
        return new Unreadable(
          new ParseError({
            message: `Expected the response's root element <${outputXmlName}>, got <${Object.keys(parsed)[0] ?? ""}>`,
          }),
          bodyText,
        );
      }

      if (isUnwrappedOutput && unwrappedPropName) {
        const textContent = extractTextContent(rawContent);
        if (textContent !== undefined) {
          result[String(unwrappedPropName)] = textContent;
        }
      } else if (rawContent && typeof rawContent === "object") {
        Object.assign(result, deserializeObject(outputAst, rawContent as Record<string, unknown>));
      }
    }

    return result;
  }
};

/**
 * Whether a 2xx document is S3's `<Error>` body, for an output whose own
 * root element has another name.
 */
const isErrorDocument = (parsed: Record<string, unknown>, root: string | undefined): boolean =>
  root !== "Error" && Object.hasOwn(parsed, "Error");

// =============================================================================
// XML Serialization
// =============================================================================

/** A namespace declaration attribute: ` xmlns="uri"`, or ` xmlns:prefix="uri"`. */
const nsAttribute = (uri: string | undefined, prefix: string | undefined): string =>
  uri === undefined ? "" : ` xmlns${prefix ? `:${prefix}` : ""}="${escapeXml(uri)}"`;

/** The namespace of a document root: its shape's, or the service's. */
const rootNs = (ast: AST.AST): string =>
  nsAttribute(getXmlNamespace(ast), getAnnotationUnwrap<string>(ast, xmlNamespacePrefixSymbol));

/** The namespace of a member, list member, or map key or value. */
const ownNs = (ast: AST.AST): string =>
  nsAttribute(
    getOwnAnnotation<string>(ast, xmlNamespaceSymbol),
    getOwnAnnotation<string>(ast, xmlNamespacePrefixSymbol),
  );

const memberNs = (prop: AST.PropertySignature): string =>
  nsAttribute(
    getMemberAnnotation<string>(prop, xmlNamespaceSymbol),
    getMemberAnnotation<string>(prop, xmlNamespacePrefixSymbol),
  );

/** A member's element name: its own `@xmlName`, or its name. */
const memberXmlName = (prop: AST.PropertySignature): string =>
  getMemberAnnotation<string>(prop, xmlNameSymbol) ?? String(prop.name);

/** How a structure member serializes, read from the schema once per structure. */
interface MemberWritePlan {
  readonly key: string;
  readonly type: AST.AST;
  readonly xmlName: string;
  readonly attribute: boolean;
  readonly ns: string;
  readonly map: boolean;
  readonly flattened: boolean;
  readonly elementAST: AST.AST | undefined;
}

const structPlans = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlyArray<MemberWritePlan>>();
const structPlanOf = (ast: AST.AST): ReadonlyArray<MemberWritePlan> => {
  let plan = structPlans.get(ast);
  if (plan === undefined) {
    plan = getEncodedPropertySignatures(ast).map((prop) => ({
      key: String(prop.name),
      type: prop.type,
      xmlName: memberXmlName(prop),
      attribute: hasXmlAttribute(prop),
      ns: memberNs(prop),
      map: isMapAST(prop.type),
      flattened: hasXmlFlattened(prop),
      elementAST: getArrayElementAST(prop.type),
    }));
    structPlans.set(ast, plan);
  }
  return plan;
};

/** How a list's items serialize, read from the schema once per list. */
interface ListWritePlan {
  readonly elementAST: AST.AST | undefined;
  readonly itemTag: string;
  readonly itemNs: string;
}

const listPlans = /*@__PURE__*/ new WeakMap<AST.AST, ListWritePlan>();
const listPlanOf = (ast: AST.AST): ListWritePlan => {
  let plan = listPlans.get(ast);
  if (plan === undefined) {
    const elementAST = getArrayElementAST(ast);
    plan = {
      elementAST,
      itemTag: (elementAST && getXmlNameFromAST(elementAST)) ?? "member",
      itemNs: elementAST ? ownNs(elementAST) : "",
    };
    listPlans.set(ast, plan);
  }
  return plan;
};

/** How a map's entries serialize, read from the schema once per map. */
interface MapWritePlan {
  readonly kv: { keyAST: AST.AST; valueAST: AST.AST } | undefined;
  readonly keyTag: string;
  readonly valueTag: string;
  readonly keyNs: string;
  readonly valueNs: string;
}

const mapPlans = /*@__PURE__*/ new WeakMap<AST.AST, MapWritePlan>();
const mapPlanOf = (ast: AST.AST): MapWritePlan => {
  let plan = mapPlans.get(ast);
  if (plan === undefined) {
    const kv = getMapKeyValueAST(ast);
    plan = {
      kv,
      keyTag: (kv && getXmlNameFromAST(kv.keyAST)) ?? "key",
      valueTag: (kv && getXmlNameFromAST(kv.valueAST)) ?? "value",
      keyNs: kv ? ownNs(kv.keyAST) : "",
      valueNs: kv ? ownNs(kv.valueAST) : "",
    };
    mapPlans.set(ast, plan);
  }
  return plan;
};

const element = (tag: string, content: string, ns = ""): string =>
  `<${tag}${ns}>${content}</${tag}>`;

/** `ns` is the element's namespace declaration (see {@link nsAttribute}). */
function serializeValue(ast: AST.AST, value: unknown, tagName?: string, ns = ""): string {
  if (value == null) return "";

  // Primitives and Dates
  if (typeof value !== "object") {
    const content = escapeXml(String(value));
    return tagName ? element(tagName, content, ns) : content;
  }

  if (value instanceof Date) {
    const content = formatTimestamp(value, getTimestampFormatFromAST(ast));
    return tagName ? element(tagName, content, ns) : content;
  }

  // Maps
  if (tagName && isMapAST(ast)) {
    return serializeMap(ast, value as Record<string, unknown>, tagName, false, ns);
  }

  // Lists: <List><member>a</member><member>b</member></List>, the member
  // renamed by its `@xmlName`
  if (tagName && Array.isArray(value)) {
    const { elementAST, itemTag, itemNs } = listPlanOf(ast);
    const items = value.map((item) => serializeValue(elementAST ?? ast, item, itemTag, itemNs));
    return element(tagName, items.join(""), ns);
  }

  // Arrays
  if (Array.isArray(value)) {
    const elementAST = getArrayElementAST(ast);
    const tag = elementAST && getIdentifier(elementAST);
    return value
      .map((item, i) => serializeValue(elementAST ?? ast, item, tag, i === 0 ? ns : ""))
      .join("");
  }

  // Objects
  return serializeObject(ast, value as Record<string, unknown>, tagName, ns);
}

/**
 * A structure. Only a document root carries the structure's own namespace
 * (the caller passes it); a member element carries the member's.
 */
function serializeObject(
  ast: AST.AST,
  value: Record<string, unknown>,
  tagName?: string,
  ns = "",
): string {
  const attrs: string[] = [];
  const elems: string[] = [];

  for (const m of structPlanOf(ast)) {
    const v = value[m.key];
    if (v === undefined) continue;

    const xmlName = m.xmlName;
    if (m.attribute) {
      attrs.push(`${xmlName}="${escapeXml(String(v))}"`);
      continue;
    }

    const propNs = m.ns;
    if (m.map) {
      elems.push(serializeMap(m.type, v as Record<string, unknown>, xmlName, m.flattened, propNs));
      continue;
    }
    if (!Array.isArray(v)) {
      elems.push(serializeValue(m.type, v, xmlName, propNs));
      continue;
    }

    if (m.flattened) {
      const elementAST = m.elementAST;
      elems.push(
        v.map((item) => serializeValue(elementAST ?? m.type, item, xmlName, propNs)).join(""),
      );
    } else {
      elems.push(serializeValue(m.type, v, xmlName, propNs));
    }
  }

  if (!tagName) return elems.join("");

  const attrStr = ns + (attrs.length ? ` ${attrs.join(" ")}` : "");
  return `<${tagName}${attrStr}>${elems.join("")}</${tagName}>`;
}

/**
 * A map: `<Map><entry><key>k</key><value>v</value></entry>...</Map>`, or for
 * a flattened map the member element once per entry,
 * `<Map><key>k</key><value>v</value></Map>...`. `@xmlName` on the map's key
 * and value renames `<key>` and `<value>`.
 */
function serializeMap(
  ast: AST.AST,
  value: Record<string, unknown>,
  tagName: string,
  flattened: boolean,
  ns = "",
): string {
  const { kv, keyTag, valueTag, keyNs, valueNs } = mapPlanOf(ast);
  const entries: string[] = [];
  for (const [k, v] of Object.entries(value)) {
    if (v === undefined) continue;
    entries.push(
      element(keyTag, escapeXml(k), keyNs) +
        serializeValue(kv?.valueAST ?? ast, v, valueTag, valueNs),
    );
  }
  if (flattened) return entries.map((entry) => element(tagName, entry, ns)).join("");
  return element(tagName, entries.map((entry) => `<entry>${entry}</entry>`).join(""), ns);
}

// =============================================================================
// XML Deserialization
// =============================================================================

function isStructureAST(ast: AST.AST): boolean {
  const unwrapped = unwrapUnion(ast);
  if (unwrapped !== ast) return isStructureAST(unwrapped);
  if (ast._tag === "Suspend") return isStructureAST(ast.thunk());
  if (ast.encoding && ast.encoding.length > 0) {
    return isStructureAST(ast.encoding[0].to);
  }
  return ast._tag === "Objects" && ast.indexSignatures.length === 0;
}

/** What deserializing a value of a schema needs to know about it, read once per schema. */
interface ValuePlan {
  readonly structure: boolean;
  /** Maps: the key and value schemas, and the tags of the key and value. */
  readonly map:
    | {
        readonly value: AST.AST;
        readonly keyTag: string;
        readonly valueTag: string;
      }
    | undefined;
  readonly string: boolean;
  readonly array: boolean;
  readonly number: boolean;
  readonly boolean: boolean;
  /** Arrays: the element schema. */
  readonly element: AST.AST | undefined;
  /**
   * Arrays: the element's wrapper tag -- its xmlName trait, then its class
   * identifier, then the Smithy default wrapper for non-flattened lists,
   * <member> (e.g. CloudFront RealtimeLogConfig.EndPoints, whose list
   * member carries no xmlName trait and arrives as
   * <EndPoints><member>...</member>).
   */
  readonly elementTag: string | undefined;
}

const valuePlans = /*@__PURE__*/ new WeakMap<AST.AST, ValuePlan>();

const valuePlanOf = (ast: AST.AST): ValuePlan => {
  let plan = valuePlans.get(ast);
  if (plan === undefined) {
    const kv = isMapAST(ast) ? getMapKeyValueAST(ast) : undefined;
    const array = !kv && isArrayAST(ast);
    const element = array ? getArrayElementAST(ast) : undefined;
    plan = {
      structure: isStructureAST(ast),
      map: kv && {
        value: kv.valueAST,
        keyTag: getXmlNameFromAST(kv.keyAST) ?? "key",
        valueTag: getXmlNameFromAST(kv.valueAST) ?? "value",
      },
      string: isStringAST(ast),
      array,
      number: isNumberAST(ast),
      boolean: isBooleanAST(ast),
      element,
      elementTag: element ? (getXmlNameFromAST(element) ?? getIdentifier(element)) : undefined,
    };
    valuePlans.set(ast, plan);
  }
  return plan;
};

const MEMBER = ["member"];

const isEmptyObject = (value: object): boolean => {
  for (const _ in value) return false;
  return true;
};

function deserializeValue(ast: AST.AST, value: unknown, flattened = false): unknown {
  if (value == null) return undefined;
  const plan = valuePlanOf(ast);

  // Maps; an empty wrapper element is an empty map
  const map = plan.map;
  if (map) {
    if (value === "") return flattened ? undefined : {};
    return readXmlMap(value, flattened, map.keyTag, map.valueTag, (v) =>
      deserializeValue(map.value, v),
    );
  }
  if (!plan.structure) value = elementText(value);

  // An empty element is a present structure, or an empty list.
  if (
    value === "" ||
    (typeof value === "object" && !Array.isArray(value) && isEmptyObject(value as object))
  ) {
    if (plan.structure) return {};
    if (plan.array) return [];
    return value === "" && plan.string ? "" : undefined;
  }

  if (plan.array) {
    const elAST = plan.element;
    if (!elAST) return Array.isArray(value) ? value : [value];

    // Handle wrapped arrays: { Item: [...] }
    const unwrapped = unwrapArrayValue(value, plan.elementTag, MEMBER);

    const items = Array.isArray(unwrapped) ? unwrapped : [unwrapped];
    return items.map((item) => deserializeValue(elAST, item));
  }

  if (typeof value === "string") {
    // Dates stay as strings - the codec converts them
    if (plan.number) return Number(value);
    if (plan.boolean) return value.trim() === "true";
    return value;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    return deserializeObject(ast, value as Record<string, unknown>);
  }

  return value;
}

/**
 * Extract text content from the compact XML representation.
 * Handles: { "#text": "value", "@_xmlns": "..." } -> "value"
 * Or: { "@_xmlns": "..." } (empty element) -> undefined
 */
function extractTextContent(value: unknown): unknown {
  if (value == null) return undefined;
  if (typeof value !== "object") return value;

  const obj = value as Record<string, unknown>;
  if ("#text" in obj) return obj["#text"];
  if (Object.keys(obj).every((k) => k.startsWith("@_"))) return undefined;
  return value;
}

/** How one output member is read from its XML element, read from its traits once. */
interface MemberPlan {
  readonly key: string;
  readonly type: AST.AST;
  readonly payload: boolean;
  readonly xmlName: string;
  /** XML attributes: the parser's key for the attribute (`@_name`). */
  readonly attribute: string | undefined;
  /** Flattened lists: the element schema. */
  readonly flattened: AST.AST | undefined;
  /** Flattened maps: each entry is a member element. */
  readonly flattenedMap: boolean;
}

const memberPlans = /*@__PURE__*/ new WeakMap<AST.AST, ReadonlyArray<MemberPlan>>();

const memberPlansOf = (ast: AST.AST): ReadonlyArray<MemberPlan> => {
  let plans = memberPlans.get(ast);
  if (plans === undefined) {
    const out: MemberPlan[] = [];
    for (const prop of getEncodedPropertySignatures(ast)) {
      // Skip the members bound to response headers. A response has no
      // query or path, so `@httpQuery` and `@httpLabel` members are read
      // from the body.
      if (getHttpHeader(prop) || getHttpPrefixHeaders(prop)) continue;
      const key = String(prop.name);
      const xmlName = memberXmlName(prop);
      out.push({
        key,
        type: prop.type,
        payload: hasHttpPayload(prop),
        xmlName,
        // Handle XML attributes (parser prefixes attributes with @_)
        attribute: hasXmlAttribute(prop) ? `@_${xmlName}` : undefined,
        flattened:
          hasXmlFlattened(prop) && isArrayAST(prop.type)
            ? (getArrayElementAST(prop.type) ?? prop.type)
            : undefined,
        flattenedMap: hasXmlFlattened(prop) && isMapAST(prop.type),
      });
    }
    plans = out;
    memberPlans.set(ast, plans);
  }
  return plans;
};

function deserializeObject(ast: AST.AST, value: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const member of memberPlansOf(ast)) {
    const key = member.key;

    if (member.payload) {
      result[key] = deserializeValue(member.type, value);
      continue;
    }

    if (member.attribute !== undefined) {
      const attrValue = value[member.attribute];
      if (attrValue !== undefined) {
        result[key] = deserializeValue(member.type, attrValue);
      }
      continue;
    }

    const propValue = value[member.xmlName];
    if (propValue === undefined) continue;

    if (member.flattened !== undefined) {
      const elAST = member.flattened;
      const items = Array.isArray(propValue) ? propValue : [propValue];
      result[key] = items.map((item) => deserializeValue(elAST, item));
    } else {
      const deserialized = deserializeValue(member.type, propValue, member.flattenedMap);
      if (deserialized !== undefined) {
        result[key] = deserialized;
      }
    }
  }

  return result;
}

/** S3's HTML error pages are under 1 KiB; a longer HTML body is not one of them. */
const MAX_HTML_ERROR_LENGTH = 64 * 1024;

/**
 * Parse HTML error responses (e.g., S3 503 Slow Down rate limiting).
 * Format: <html>...<li>Code: SlowDown</li><li>Message: ...</li>...</html>
 */
function parseHtmlError(
  html: string,
): { errorCode: string; data: Record<string, unknown> } | undefined {
  // Extract <li>Key: Value</li> pairs. Neither group crosses a `<`, so each
  // attempt stops at the next tag and the scan stays linear.
  const liPattern = /<li>([^:<]+):([^<]*)<\/li>/gi;
  const data: Record<string, string> = {};
  let errorCode: string | undefined;

  let match: RegExpExecArray | null;
  while ((match = liPattern.exec(html)) !== null) {
    const key = match[1].trim();
    const value = match[2].trim();
    if (key === "Code") {
      errorCode = sanitizeErrorCode(value);
    } else {
      data[key] = value;
    }
  }

  if (!errorCode) return undefined;

  return { errorCode, data };
}
