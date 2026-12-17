/**
 * The service a PDS forwards a call to: the `atproto-proxy` header
 * (https://atproto.com/specs/xrpc#service-proxying), `<did>#<service id>`.
 *
 * A call picks it in this order:
 *
 * 1. the call's own `atprotoProxy` member
 *    (`ChatConvo.listConvos({ atprotoProxy: "did:web:...#bsky_chat" })`)
 * 2. the {@link AtprotoProxy} layer, for every call in a scope
 *    (`Effect.provide(Bluesky.atprotoProxy("did:plc:...#atproto_labeler"))`)
 * 3. the service's default: {@link BSKY_CHAT} for the `chat-*` services,
 *    none for the others (the PDS answers `com.atproto.*` itself and
 *    forwards `app.bsky.*` to its AppView)
 *
 * An Ozone moderation service (`ozone-*`) has no default: name its labeler
 * with the layer or the member.
 */

import * as Context from "effect/Context";
import * as Layer from "effect/Layer";

/** Bluesky's chat service, where `chat.bsky.*` calls go. */
export const BSKY_CHAT = "did:web:api.bsky.chat#bsky_chat";

export class AtprotoProxy
  extends /*@__PURE__*/ Context.Service<AtprotoProxy, string>()("Bluesky::AtprotoProxy") {}

/** Forward every call in a scope to one service, e.g. `atprotoProxy("did:plc:...#atproto_labeler")`. */
export const atprotoProxy = (service: string): Layer.Layer<AtprotoProxy> =>
  Layer.succeed(AtprotoProxy, service);
