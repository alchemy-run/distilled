import { toVerbNoun } from "@distilled.cloud/dev/codegen/rewrite-operation-ids";

/** Operation trait: the `OpenAI-Beta` header every call of the operation sends. */
export const BETA_HEADER_TRAIT = "com.openai#betaHeader";

/** Operation names the document's ids and summaries do not give, by operationId. */
export const OPERATION_NAMES: Readonly<Record<string, string>> = {
  Compactconversation: "compactResponse",
  Getinputtokencounts: "countResponseInputTokens",
  "create-live": "createLiveSession",
  completeUpload: "completeUpload",
  getChatCompletionMessages: "listChatCompletionMessages",
  listFilesInVectorStoreBatch: "listVectorStoreFileBatchFiles",
  "Listtheexternalkeyconfigsregisteredontheuser'sorganization": "listExternalKeys",
  Addanexternalkeyconfigforanorganization: "createExternalKey",
  Retrieveanexternalkeyregistration: "getExternalKey",
  "Deleteanexternalkeyconfigfortheuser'sorganization": "deleteExternalKey",
  "Validateanexternalkeyconfigfortheuser'sorganization": "validateExternalKey",
  "usage-costs": "getCosts",
  "usage-audio-speeches": "getAudioSpeechesUsage",
  "usage-audio-transcriptions": "getAudioTranscriptionsUsage",
  "usage-code-interpreter-sessions": "getCodeInterpreterSessionsUsage",
  "usage-completions": "getCompletionsUsage",
  "usage-embeddings": "getEmbeddingsUsage",
  "usage-file-search-calls": "getFileSearchCallsUsage",
  "usage-images": "getImagesUsage",
  "usage-moderations": "getModerationsUsage",
  "usage-vector-stores": "getVectorStoresUsage",
  "usage-web-search-calls": "getWebSearchCallsUsage",
  OrganizationDecisionsusage: "getDecisionsUsage",
};

const ARTICLES: ReadonlySet<string> = new Set(["a", "an", "the"]);

/**
 * An operation's name. Many ids are the summary with its spaces taken out
 * (`Retrieveahealthalertrule`, "Retrieve a health alert rule"): the words
 * come from the summary. ChatKit's end in `Method`.
 */
export const operationName = (id: string, summary: string | undefined): string => {
  if (id in OPERATION_NAMES) return OPERATION_NAMES[id]!;
  const words = (summary ?? "").match(/[A-Za-z0-9]+/g) ?? [];
  if (words.length > 1 && words.join("").toLowerCase() === id.toLowerCase()) {
    return toVerbNoun(
      words
        .filter((word) => !ARTICLES.has(word.toLowerCase()))
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(""),
    );
  }
  return toVerbNoun(id.replace(/Method$/, ""));
};
