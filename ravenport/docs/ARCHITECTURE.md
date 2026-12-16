# RAVENPORT architecture

## Product model

RAVENPORT is a multi-sided commercial exchange, not a single-vendor online shop.
The same person can act as buyer, seller, service provider, transporter or business
representative. A profile can participate in multiple organizations. A business
can authorize employees with distinct responsibilities.

The platform supports two explicit transaction paths:

1. **Direct connection** — discovery and communication occur on RAVENPORT; the
   parties independently conclude the transaction. The interface must clearly
   state that platform-managed payment or dispute protection does not apply.
2. **Facilitated transaction** — terms are recorded, a payment provider is used,
   fulfilment is monitored, evidence is retained and settlement/refunds follow
   the provider's capabilities and applicable law.

## Core domains

Identity; organizations; geography; category engine; listings; wanted requests;
search and matching; offers and quotations; messaging; transaction agreements;
payments and ledger; logistics; trust and safety; disputes; reviews; subscriptions;
advertising; administration and analytics.

## Architectural approach

Start with a modular monolith API and a separately deployed web frontend.
Keep domain boundaries explicit. Add workers for asynchronous notifications,
matching, webhook processing and scheduled tasks. Split services only when
operational scale and team ownership justify it.

## Universal category model

The listing record carries common searchable fields. Category attribute definitions
describe validated category-specific fields. Example agriculture attributes:
grade, harvest date, quantity, weight and storage. Electronics: make, model,
condition and warranty. Transport: vehicle capacity, route and availability.
Services: scope, qualifications and milestones. Digital: format, licence and
compatibility. Property: location, size and title/ownership evidence.

Do not treat arbitrary JSON as trusted. Validate submitted attributes against
the active category schema in the API before publishing.

## Future transaction model

Do not collapse all progress into one status. Maintain independent dimensions:
transaction state, payment state, fulfilment state, dispute state and settlement
state. Preserve accepted terms as immutable snapshots. Support partial delivery,
multiple participants and multi-currency accounting.

## Payments

Payment integration must use a provider adapter. Verify signed provider callbacks,
deduplicate webhook events, reconcile provider records and never trust screenshots
or client-submitted payment claims. Do not describe the platform as an escrow
provider or custodian unless it has the required authorization.
