import { toBase64 } from "@distilled.cloud/core/base64";

export const KEY_ID = "2X9R4HXF34";
export const ISSUER_ID = "57246542-96fe-1a63-e053-0824d011072a";

/** A fresh P-256 key pair: the private half as the `.p8` file Apple issues. */
export const generateKey = async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
    "verify",
  ]);
  const der = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  const body = toBase64(der)
    .match(/.{1,64}/g)!
    .join("\n");
  return {
    p8: `-----BEGIN PRIVATE KEY-----\n${body}\n-----END PRIVATE KEY-----\n`,
    publicKey: pair.publicKey,
  };
};
