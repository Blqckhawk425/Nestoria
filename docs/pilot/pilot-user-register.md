# Pilot User Register — 20-User Controlled Pilot

## Organization A: `pilot-alpha` (Primary Pilot)

| # | Name | Email | Role | Purpose |
|---|------|-------|------|---------|
| 1 | Chidi Okonkwo | `chidi@pilot-alpha.test` | OWNER | Platform admin, full control |
| 2 | Amina Bello | `amina@pilot-alpha.test` | COMPANY_EXECUTIVE | Business oversight |
| 3 | Tunde Adeyemi | `tunde@pilot-alpha.test` | PROPERTY_MANAGER | Day-to-day property ops |
| 4 | Ngozi Okafor | `ngozi@pilot-alpha.test` | PROPERTY_MANAGER | Backup property ops |
| 5 | Emeka Nwosu | `emeka@pilot-alpha.test` | AGENT | Tenant sourcing, showings |
| 6 | Fatima Hassan | `fatima@pilot-alpha.test` | AGENT | Tenant sourcing, showings |
| 7 | Obinna Eze | `obinna@pilot-alpha.test` | LANDLORD | Owns 2 properties |
| 8 | Bola Adewale | `bola@pilot-alpha.test` | LANDLORD | Owns 1 property |
| 9 | Chiamaka Obi | `chi@pilot-alpha.test` | TENANT | Unit 1A, pays rent |
| 10 | Yusuf Ibrahim | `yusuf@pilot-alpha.test` | TENANT | Unit 2B, reports maintenance |
| 11 | Aisha Mohammed | `aisha@pilot-alpha.test` | TENANT | Unit 3C, active lease |
| 12 | Kemi Afolabi | `kemi@pilot-alpha.test` | TENANT | Unit 1B, overdue invoice |
| 13 | Dafe Oghene | `dafe@pilot-alpha.test` | ACCOUNTANT | Invoice/payment oversight |
| 14 | Sade Ogunlana | `sade@pilot-alpha.test` | MAINTENANCE | Field maintenance tech |
| 15 | Chukwuemeka Okoro | `chuks@pilot-alpha.test` | MAINTENANCE | Backup maintenance |
| 16 | Halima Bello | `halima@pilot-alpha.test` | SERVICE_PROVIDER | External plumbing vendor |
| 17 | Femi Ogundimu | `femi@pilot-alpha.test` | STAFF | General operations |
| 18 | Yetunde Balogun | `yetunde@pilot-alpha.test` | VIEWER | Read-only auditor |
| 19 | Ikenna Chukwu | `ikenna@pilot-alpha.test` | ADMIN | Org member management |
| 20 | Zainab Aliyu | `zainab@pilot-alpha.test` | MANAGER | Cross-property oversight |

## Organization B: `pilot-beta` (Isolation Verification)

| # | Name | Email | Role | Purpose |
|---|------|-------|------|---------|
| 1 | Segun Adeleke | `segun@pilot-beta.test` | OWNER | Beta org owner |
| 2 | Funke Akindele | `funke@pilot-beta.test` | TENANT | Beta tenant |

## Notes

- All emails use `.test` TLD (RFC 2606 reserved, never routed)
- Password for all pilot users: `Pilot@2026!Secure` (12+ chars, meets complexity)
- ORGA has 20 users, ORGB has 2 users (isolation verification)
- Total: 22 users across 2 organizations
- Roles exercise all 12 `OrganizationRole` values
- Every user has at least one realistic workflow to execute
