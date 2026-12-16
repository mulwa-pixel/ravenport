# RAVENPORT initial ERD

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : provisions
  PROFILES ||--o{ BUSINESSES : creates
  BUSINESSES ||--o{ BUSINESS_MEMBERS : has
  PROFILES ||--o{ BUSINESS_MEMBERS : joins
  CATEGORIES ||--o{ CATEGORY_ATTRIBUTES : defines
  CATEGORIES ||--o{ LISTINGS : classifies
  PROFILES ||--o{ LISTINGS : owns
  BUSINESSES o|--o{ LISTINGS : publishes
  LISTINGS ||--o{ LISTING_MEDIA : contains
  LISTINGS ||--o| LISTING_INVENTORY : tracks
  CATEGORIES ||--o{ WANTED_REQUESTS : classifies
  PROFILES ||--o{ WANTED_REQUESTS : requests
  BUSINESSES o|--o{ WANTED_REQUESTS : requests_for
  COUNTRIES ||--o{ PROFILES : home_country
  CURRENCIES ||--o{ PROFILES : preference
  COUNTRIES ||--o{ LISTINGS : located_in
  CURRENCIES ||--o{ LISTINGS : priced_in
```

The next commerce ERD adds offers, conversations, messages, transaction participants,
agreement snapshots, payment intents, provider events, ledger journals, shipments,
disputes, evidence and reviews.
