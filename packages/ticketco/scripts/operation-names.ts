/**
 * Names for the TicketCo operations, keyed by `METHOD path`. No operation in
 * TicketCo's documents has an `operationId`, and the route alone names many
 * of them badly (`GET /events/v1/{account_uuid}` lists events; `PUT` is an
 * update, a refund or a check-in). Each name here is the operation's
 * `summary` in the spec, verb first (`Book a reservation` → `bookReservation`).
 * One map serves every document: a key names one route of one component.
 */
export const operationNames: Record<string, string> = {
  // Arenas v2
  "GET /arenas/v2/{account_id}/{arena_id}/sections": "listSections",
  "GET /arenas/v2/{account_id}/{arena_id}/sections/{section_id}/details": "getSectionDetails",

  // Authentications v1
  "POST /authentications/v1/credentials": "authenticateUser",
  "POST /authentications/v1/code": "authenticateDeviceCode",

  // Authorizations v1
  "GET /authorizations/v1": "listAuthorizations",

  // Bookings v1
  "GET /bookings/v1/{account_id}/{reservation_uuid}": "getBooking",
  "PUT /bookings/v1/{account_id}/{reservation_uuid}/refund": "refundBooking",
  "GET /bookings/v1/{account_id}/{reservation_uuid}/profile-invitation/eligibility":
    "getProfileInvitationEligibility",
  "POST /bookings/v1/{account_id}/{reservation_uuid}/profile-invitation/prepare":
    "prepareProfileInvitation",

  // Brandings v1
  "GET /brandings/v1/{account_id}/current": "getCurrentBranding",

  // Configurations v1
  "GET /configurations/v1/{account_uuid}/online_distribution_sms":
    "getOnlineDistributionSmsConfiguration",
  "PUT /configurations/v1/{account_uuid}/online_distribution_sms":
    "updateOnlineDistributionSmsConfiguration",
  "GET /configurations/v1/{account_uuid}": "getOrganizer",

  // Core v1
  "GET /jsonapi/v1/{account_uuid}/events": "listEvents",
  "GET /jsonapi/v1/{account_uuid}/events/{event_uuid}/ticket_types": "listTicketTypes",
  "GET /jsonapi/v1/{account_uuid}/events/{event_uuid}/tickets/usage": "listTicketUsages",
  "GET /core/v1/{account_id}/jobs-activities/{jobs_activity_id}": "getJobsActivity",

  // Discounts v1
  "GET /discounts/v1/{account_id}/{discount_id}": "getDiscount",
  "GET /discounts/v1/{account_id}/{discount_id}/usage": "getDiscountUsage",
  "GET /discounts/v1/{account_id}": "listDiscounts",
  "POST /discounts/v1/{account_id}/{discount_id}/apply": "applyDiscount",
  "POST /discounts/v1/{account_id}/{discount_id}/release": "releaseDiscount",

  // Distributions v1
  "GET /distributions/v1/{account_uuid}/methods": "listDistributionMethods",
  "GET /distributions/v1/{account_uuid}/methods/resolve": "resolveDistributionMethods",

  // Eligibility v1
  "GET /eligibility/v1/{account_id}/{inventory_id}/products/{product_id}/rules": "listProductRules",
  "POST /eligibility/v1/{account_id}/{inventory_id}/products/{product_id}/rules":
    "createProductRule",
  "PUT /eligibility/v1/{account_id}/{inventory_id}/products/{product_id}/rules/{rule_id}":
    "updateProductRule",
  "DELETE /eligibility/v1/{account_id}/{inventory_id}/products/{product_id}/rules/{rule_id}":
    "deleteProductRule",
  "GET /eligibility/v1/{account_id}/{inventory_id}/sales_windows": "listSalesWindows",
  "POST /eligibility/v1/{account_id}/{inventory_id}/sales_windows": "createSalesWindow",
  "GET /eligibility/v1/{account_id}/{inventory_id}/sales_windows/{window_id}": "getSalesWindow",
  "PUT /eligibility/v1/{account_id}/{inventory_id}/sales_windows/{window_id}": "updateSalesWindow",
  "DELETE /eligibility/v1/{account_id}/{inventory_id}/sales_windows/{window_id}":
    "deleteSalesWindow",
  "GET /eligibility/v1/{account_id}/{inventory_id}/verdicts": "getVerdicts",
  "GET /eligibility/v1/{account_id}/{inventory_id}/rules": "listEventRules",
  "POST /eligibility/v1/{account_id}/{inventory_id}/rules": "createEventRule",
  "PUT /eligibility/v1/{account_id}/{inventory_id}/rules/{rule_id}": "updateEventRule",
  "DELETE /eligibility/v1/{account_id}/{inventory_id}/rules/{rule_id}": "deleteEventRule",
  "GET /eligibility/v1/{account_id}/{inventory_id}/allowances": "getAllowances",

  // Events v1
  "POST /events/v1/{account_id}/season_passes/{season_pass_id}": "freeSeasonPassTicket",
  "GET /events/v1/{account_id}/subscriptions": "listSubscriptionEvents",
  "GET /events/v1/{account_uuid}/subscriptions/{event_uuid}": "getSubscriptionEvent",
  "PUT /events/v1/{account_uuid}/subscriptions/{event_uuid}": "updateSubscriptionEvent",
  "GET /events/v1/{account_uuid}/templates": "listEventTemplates",
  "GET /events/v1/{account_uuid}": "listEvents",
  "POST /events/v1/{account_uuid}": "createEvent",
  "GET /events/v1/{account_uuid}/{event_uuid}": "getEvent",
  "PUT /events/v1/{account_uuid}/{event_uuid}": "updateEvent",
  "POST /events/v1/{account_id}/{event_id}/copy": "copyEvent",
  "POST /events/v1/{account_uuid}/{event_uuid}/publish": "publishEvent",
  "PUT /events/v1/{account_id}/{event_id}/update_capacity": "updateEventCapacity",

  // Events v2
  "GET /events/v2/{account_id}": "listEvents",
  "GET /events/v2/{account_id}/{event_id}": "getEvent",
  "POST /events/v2/{account_id}/{event_id}/capacities": "createCapacity",
  "GET /events/v2/{account_id}/{event_id}/capacities": "listCapacities",
  "GET /events/v2/{account_id}/{event_id}/capacities/{capacity_id}": "getCapacity",
  "POST /events/v2/{account_id}/{event_id}/products": "createProduct",
  "GET /events/v2/{account_id}/{event_id}/products/{product_id}": "getProduct",
  "PATCH /events/v2/{account_id}/{event_id}/products/{product_id}": "updateProduct",
  "DELETE /events/v2/{account_id}/{event_id}/products/{product_id}": "deleteProduct",
  "GET /events/v2/{account_id}/{event_id}/tickets": "listEventTickets",

  // Gift Cards v1
  "POST /gift_cards/v1/{account_id}/lookups": "lookUpGiftCard",
  "GET /gift_cards/v1/{account_id}/{id}": "getGiftCard",
  "GET /gift_cards/v1/{account_id}": "listBalanceItems",
  "POST /gift_cards/v1/{account_id}/locks": "createLock",
  "PATCH /gift_cards/v1/{account_id}/locks": "updateLocks",
  "POST /gift_cards/v1/{account_id}/locks/release": "releaseLocks",
  "POST /gift_cards/v1/{account_id}/{id}/locks": "createGiftCardLock",
  "PATCH /gift_cards/v1/{account_id}/locks/{lock_id}": "updateLock",

  // Inventory v1
  "GET /inventory/v1/{account_id}/categories": "listCategories",
  "POST /inventory/v1/{account_id}/categories": "createCategory",
  "PUT /inventory/v1/{account_id}/categories/{category_id}": "replaceCategory",
  "PATCH /inventory/v1/{account_id}/categories/{category_id}": "updateCategory",
  "GET /inventory/v1/{account_id}/categories/{category_id}": "getCategory",
  "DELETE /inventory/v1/{account_id}/categories/{category_id}": "deleteCategory",
  "GET /inventory/v1/{account_id}": "listInventories",
  "GET /inventory/v1/{account_id}/{inventory_id}": "getInventory",
  "GET /inventory/v1/{account_id}/{inventory_id}/products": "listProducts",
  "PUT /inventory/v1/{account_id}/{inventory_id}/products/{product_id}": "replaceProduct",
  "PATCH /inventory/v1/{account_id}/{inventory_id}/products/{product_id}": "updateProduct",
  "GET /inventory/v1/{account_id}/{inventory_id}/categories": "listInventoryCategories",
  "GET /inventory/v1/{account_id}/{inventory_id}/groups": "listInventoryGroups",

  // Inventory v2
  "GET /inventory/v2/{account_id}": "listInventories",
  "GET /inventory/v2/{account_id}/{inventory_id}": "getInventory",

  // Loyalty v1
  "GET /loyalty/v1/{account_id}/configurations": "listConfigurations",
  "POST /loyalty/v1/{account_id}/configurations": "createConfiguration",
  "GET /loyalty/v1/{account_id}/configurations/{configuration_id}": "getConfiguration",
  "PATCH /loyalty/v1/{account_id}/configurations/{configuration_id}": "updateConfiguration",
  "DELETE /loyalty/v1/{account_id}/configurations/{configuration_id}": "deleteConfiguration",
  "POST /loyalty/v1/{account_id}/{profile_id}/manual-adjustments": "adjustPoints",

  // Offers v1
  "PUT /offers/v1/{account_id}/{offer_id}/audience": "setOfferAudience",
  "GET /offers/v1/{account_id}": "listOffers",
  "POST /offers/v1/{account_id}": "createOffer",
  "GET /offers/v1/{account_id}/{offer_id}": "getOffer",
  "PATCH /offers/v1/{account_id}/{offer_id}": "updateOffer",
  "DELETE /offers/v1/{account_id}/{offer_id}": "deleteOffer",
  "POST /offers/v1/{account_id}/{offer_id}/cancel": "cancelOffer",
  "POST /offers/v1/{account_id}/{offer_id}/deploy": "deployOffer",
  "GET /offers/v1/{account_id}/links/{token}": "getOfferLink",
  "POST /offers/v1/{account_id}/links/{token}/accept": "acceptOfferLink",
  "POST /offers/v1/{account_id}/{offer_id}/plan": "planOffer",
  "GET /offers/v1/{account_id}/{offer_id}/product_mappings": "listProductMappings",
  "PUT /offers/v1/{account_id}/{offer_id}/product_mappings": "replaceProductMappings",
  "GET /offers/v1/{account_id}/{offer_id}/recipients": "listRecipients",
  "PATCH /offers/v1/{account_id}/{offer_id}/recipients": "updateRecipients",
  "GET /offers/v1/{account_id}/{offer_id}/recipients/export": "exportRecipients",
  "POST /offers/v1/{account_id}/{offer_id}/recipients/{recipient_id}/revoke": "revokeRecipient",
  "GET /offers/v1/{account_id}/{offer_id}/reminders": "listReminders",
  "POST /offers/v1/{account_id}/{offer_id}/reminders": "createReminder",
  "GET /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}": "getReminder",
  "PATCH /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}": "updateReminder",
  "DELETE /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}": "deleteReminder",
  "POST /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}/schedule": "scheduleReminder",
  "POST /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}/unschedule":
    "unscheduleReminder",
  "POST /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}/send": "sendReminder",
  "GET /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}/recipients":
    "listReminderRecipients",
  "PATCH /offers/v1/{account_id}/{offer_id}/reminders/{reminder_id}/recipients":
    "updateReminderRecipients",
  "GET /offers/v1/{account_id}/{offer_id}/scope": "listScope",
  "PUT /offers/v1/{account_id}/{offer_id}/scope": "replaceScope",

  // Public v1
  "GET /couponization/v1/{account_id}/{order_uuid}": "getCouponization",
  "GET /couponization/v1/{account_id}/{order_uuid}/match_tickets": "listMatchTickets",
  "GET /couponization/v1/{account_id}/{order_uuid}/match_tickets/download": "downloadMatchTickets",
  "GET /couponization/v1/{account_id}/{order_uuid}/season_tickets": "listSeasonTickets",
  "GET /couponization/v1/{account_id}/{order_uuid}/season_tickets/download":
    "downloadSeasonTickets",

  // Reservations v1
  "PATCH /reservations/v1/{account_id}/{reservation_id}/expiration": "setReservationExpiration",
  "POST /reservations/v1/{account_id}/async": "createReservationAsync",
  "GET /reservations/v1/{account_id}/{reservation_uuid}": "getReservation",
  "DELETE /reservations/v1/{account_id}/{reservation_uuid}": "deleteReservation",
  "PUT /reservations/v1/{account_id}/{reservation_uuid}": "updateReservation",
  "POST /reservations/v1/{account_uuid}/{reservation_uuid}/book": "bookReservation",
  "GET /reservations/v1/{account_id}": "listReservations",
  "POST /reservations/v1/{account_id}": "createReservation",
  "PUT /reservations/v1/{account_id}/remove": "removeReservations",
  "PATCH /reservations/v1/{account_id}/{reservation_id}/amounts": "setReservationAmounts",
  "PATCH /reservations/v1/{account_id}/{reservation_id}/personalisation":
    "setReservationPersonalisation",
  "PUT /reservations/v1/{account_id}/{reservation_id}/marketing_consent":
    "replaceReservationMarketingConsent",
  "PATCH /reservations/v1/{account_id}/{reservation_id}/marketing_consent":
    "setReservationMarketingConsent",
  "POST /reservations/v1/{account_id}/{inventory_id}": "createSmartReservation",

  // Search v1
  "GET /jsonapi/search/v1/{account_uuid}/{user_uuid}/history": "getSearchHistory",
  "GET /jsonapi/search/v1/{account_uuid}/{user_uuid}": "searchTickets",

  // Season Passes v1
  "GET /season_passes/v1/{account_id}/{id}": "getSeasonPass",
  "GET /season_passes/v1/{account_id}/{season_pass_id}/tickets": "listSeasonPassTickets",

  // SMS v1
  "POST /communications/v1/accounts": "createAccount",
  "GET /communications/v1/{account_uuid}": "getAccount",
  "PUT /communications/v1/{account_uuid}": "updateAccount",
  "POST /communications/v1/{account_uuid}/messages": "sendMessage",
  "POST /communications/v1/phone-validations": "validatePhoneNumber",

  // Subscriptions v1
  "GET /subscriptions/v1/{account_id}/{subscription_id}/events": "listSubscriptionEvents",
  "POST /subscriptions/v1/{account_id}/notify": "notifySubscriptionUsers",
  "GET /subscriptions/v1/{account_id}/{subscription_id}/payments": "listSubscriptionPayments",
  "PUT /subscriptions/v1/{account_id}/{subscription_id}/payments/{payment_id}/refund":
    "refundSubscriptionPayment",
  "GET /subscriptions/v1/{account_id}/{subscription_id}/products": "listSubscriptionProducts",
  "GET /subscriptions/v1/{account_id}/stats": "getSubscriptionStats",
  "POST /subscriptions/v1/{account_id}/{subscription_id}/action": "actOnSubscription",
  "GET /subscriptions/v1/{account_id}/{subscription_id}/adjustments": "getSubscriptionAdjustment",
  "POST /subscriptions/v1/{account_id}/{subscription_id}/adjustments": "adjustSubscription",
  "DELETE /subscriptions/v1/{account_id}/{subscription_id}/adjustments":
    "deleteSubscriptionAdjustment",
  "POST /subscriptions/v1/{account_id}/{subscription_id}/freeze": "freezeSubscription",
  "GET /subscriptions/v1/{account_id}/{subscription_id}/items": "listSubscriptionItems",
  "PUT /subscriptions/v1/{account_id}/{subscription_id}/items": "updateSubscriptionItems",
  "PUT /subscriptions/v1/{account_id}/{subscription_id}": "updateSubscription",
  "GET /subscriptions/v1/{account_id}/tiles": "listSubscriptionTiles",

  // Subscriptions v2
  "GET /subscriptions/v2/{account_id}/{subscription_id}": "getSubscription",

  // Tickets v1
  "PUT /tickets/v1/{account_id}/{ticket_id}/distribute": "distributeTicket",
  "GET /tickets/v1/{account_id}/{ticket_id}": "getTicket",
  "PUT /tickets/v1/{account_id}/{ticket_id}/update-holder": "updateTicketHolder",
  "POST /tickets/v1/{account_id}/{ticket_id}/request-refund": "requestTicketRefund",
  "PUT /tickets/v1/{account_id}/{ticket_id}/checkin": "checkInTicket",
  "GET /tickets/v1/{account_id}/{ticket_id}/upgrades": "listTicketUpgrades",
  "GET /tickets/v1/{account_id}/search": "searchTickets",

  // Tickets v2
  "GET /tickets/v2/{account_id}/{ticket_id}": "getTicket",
  "POST /tickets/v2/{account_id}/{ticket_id}/couponize": "couponizeTicket",

  // Token v1
  "GET /token/v1/accounts": "listAccounts",
  "GET /token/v1/accounts/{account_uuid}": "getAccount",

  // Users v1
  "POST /users/v1/": "createUser",
  "GET /users/v1/search": "searchUsers",
  "PUT /users/v1/{user_id}": "updateUser",
  "DELETE /users/v1/{user_id}": "deleteUser",
  "PUT /users/v1/{user_id}/update-accounts": "migrateUserAccounts",
  "PUT /users/v1/password/{user_id}": "updateUserPassword",
  "PUT /users/v1/request-reset-password-token": "requestPasswordReset",
  "PUT /users/v1/reset-password": "resetPassword",
  "PUT /users/v1/{user_id}/authenctation_code/send": "sendAuthenticationCode",
  "PUT /users/v1/{user_id}/authenctation_code/verify": "verifyAuthenticationCode",
  "GET /users/v1/me": "getMe",

  // Validators v1
  "GET /validators/v1/{device_id}": "getDevice",
  "PUT /validators/v1/{device_id}/unlink": "unlinkDevice",
};
